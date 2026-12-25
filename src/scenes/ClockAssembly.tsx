import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, ThreeEvent } from '@react-three/fiber';
import { Line } from '@react-three/drei';
import {
  BEARING_CATALOG,
  CASE_SPECS,
  COAXIAL_SHAFT_SPECS,
  MOTOR_SPECS,
} from '../data/clockSpecifications';
import {
  ROUND_GEAR_PLACEMENTS,
  SHAFT_COORDINATES,
  STANDOFF_POSITIONS_MM,
} from '../data/assemblyCoordinates';
import { AXIAL_STACKUP } from '../data/stackup';
import { COMPONENT_BY_ID } from '../data/componentRegistry';
import { canonicalClock, stepCanonicalClock } from '../simulation/simulationClock';
import { computeFullTransmission } from '../simulation/transmission';
import { computeMotorTelemetry } from '../simulation/motorModel';
import { computeSpurMeshPhase } from '../simulation/gearKinematics';
import { createEllipticalGearGeometry } from '../geometry/ellipticalGear';
import {
  createGt2BeltGeometry,
  createGt2PulleyGeometry,
  createRoundGearGeometry,
} from '../geometry/roundGear';
import {
  createCounterweightGeometry,
  createLanceHandGeometry,
  createSecondsHandGeometry,
} from '../geometry/handGeometry';
import {
  createDialPlateGeometry,
  createDialTrackGeometry,
  createWarpedDialNumeralsGeometry,
} from '../geometry/dialGeometry';
import {
  createFlutedCrownGeometry,
  createFrontBezelGeometry,
  createOuterCaseGeometry,
  createRearCoverGeometry,
  createSingleLugGeometry,
} from '../geometry/caseGeometry';
import {
  createBackplateRibsGeometry,
  createBearingBridgeGeometry,
  createMainBackplateGeometry,
} from '../geometry/backplateGeometry';
import {
  createBearingGeometry,
  createHollowCylinderGeometry,
} from '../geometry/bearingGeometry';
import {
  createHollowShaftGeometry,
  createSolidShaftGeometry,
} from '../geometry/shaftGeometry';
import { useAssemblyStore } from '../stores/assemblyStore';
import { useViewportStore } from '../stores/viewportStore';
import { useSettingsStore } from '../stores/settingsStore';
import { useSimulationStore } from '../stores/simulationStore';
import {
  getBrushedMetalTexture,
  getFinishColors,
  getGearMaterialProps,
  getPeiGrainTexture,
  resolveRenderOverrides,
} from './materials';

const PLANE_Z: Record<'P1' | 'P2' | 'P3', number> = {
  P1: 7,
  P2: 18,
  P3: 29,
};

function lineAngle(from: keyof typeof SHAFT_COORDINATES, to: keyof typeof SHAFT_COORDINATES) {
  const a = SHAFT_COORDINATES[from];
  const b = SHAFT_COORDINATES[to];
  return Math.atan2(b.yMm - a.yMm, b.xMm - a.xMm);
}

// Compute exact spur gear mounting offsets so all 6 stages (R1..R6) mesh tooth-in-valley cleanly
const STAGE_ANGLES = {
  R1: lineAngle('S', 'A'),
  R2: lineAngle('A', 'B'),
  R3: lineAngle('B', 'D'),
  R4: lineAngle('D', 'M'),
  R5: lineAngle('M', 'E'),
  R6: lineAngle('E', 'H'),
};

const ROUND_GEAR_PHASE_OFFSETS: Record<string, number> = (() => {
  const r1 = computeSpurMeshPhase(20, 40, STAGE_ANGLES.R1);
  const r2 = computeSpurMeshPhase(20, 60, STAGE_ANGLES.R2);
  const r3 = computeSpurMeshPhase(20, 40, STAGE_ANGLES.R3);
  const r4 = computeSpurMeshPhase(20, 100, STAGE_ANGLES.R4);
  const r5 = computeSpurMeshPhase(20, 60, STAGE_ANGLES.R5);
  const r6 = computeSpurMeshPhase(20, 80, STAGE_ANGLES.R6);
  return {
    'gear-r1-driver': r1.driverZeroPhase,
    'gear-r1-driven': r1.drivenZeroPhase,
    'gear-r2-driver': r2.driverZeroPhase,
    'gear-r2-driven': r2.drivenZeroPhase,
    'gear-r3-driver': r3.driverZeroPhase,
    'gear-r3-driven': r3.drivenZeroPhase,
    'gear-r4-driver': r4.driverZeroPhase,
    'gear-r4-driven': r4.drivenZeroPhase,
    'gear-r5-driver': r5.driverZeroPhase,
    'gear-r5-driven': r5.drivenZeroPhase,
    'gear-r6-driver': r6.driverZeroPhase,
    'gear-r6-driven': r6.drivenZeroPhase,
  };
})();

interface ClockAssemblyProps {
  /** Optional override for dial visibility (e.g. during cinematic Scene 03 dial fade). */
  cinematicDialOpacity?: number;
  /** Optional override for plane separation during Scene 05. */
  cinematicPlaneSpread?: number;
  /** Optional clipping planes shared from viewport. */
  clippingPlanes?: THREE.Plane[];
  /** Optional ref to root group for GLB/STL export. */
  exportGroupRef?: React.RefObject<THREE.Group | null>;
  overrideViewMode?: import('../data/clockSpecifications').RenderViewMode;
  overrideExplode?: number;
  interactive?: boolean;
}

export const ClockAssembly: React.FC<ClockAssemblyProps> = ({
  cinematicDialOpacity = 1,
  cinematicPlaneSpread = 0,
  clippingPlanes = [],
  exportGroupRef,
  overrideViewMode,
  overrideExplode,
  interactive = true,
}) => {
  const eccentricity = useSimulationStore((s) => s.eccentricity);
  const syncUiClockFromCanonical = useSimulationStore((s) => s.syncUiClockFromCanonical);

  const selectedId = useAssemblyStore((s) => s.selectedComponentId);
  const hoveredId = useAssemblyStore((s) => s.hoveredComponentId);
  const hiddenIds = useAssemblyStore((s) => s.hiddenComponentIds);
  const isolatedId = useAssemblyStore((s) => s.isolatedComponentId);
  const storeExplodeAmount = useAssemblyStore((s) => s.explodeAmount);
  const explodeSubsystem = useAssemblyStore((s) => s.explodeSubsystem);
  const explodeAnimating = useAssemblyStore((s) => s.explodeAnimating);
  const setExplodeAmount = useAssemblyStore((s) => s.setExplodeAmount);
  const stopAutoExplode = useAssemblyStore((s) => s.stopAutoExplode);
  const selectComponent = useAssemblyStore((s) => s.selectComponent);
  const setHoveredComponent = useAssemblyStore((s) => s.setHoveredComponent);
  const requestFocusComponent = useAssemblyStore((s) => s.requestFocusComponent);
  const powerFlowPath = useAssemblyStore((s) => s.powerFlowPath);
  const highlightedStackupId = useAssemblyStore((s) => s.highlightedStackupId);

  const storeViewMode = useViewportStore((s) => s.viewMode);
  const viewMode = overrideViewMode ?? storeViewMode;
  const explodeAmount = overrideExplode ?? storeExplodeAmount;
  const xrayOpacity = useViewportStore((s) => s.xrayOpacity);
  const sixtySecondMode = useViewportStore((s) => s.sixtySecondMode);
  const distortionOverlay = useViewportStore((s) => s.distortionOverlay);
  const measurementMode = useViewportStore((s) => s.measurementMode);
  const addMeasurementPoint = useViewportStore((s) => s.addMeasurementPoint);
  const museumMode = useViewportStore((s) => s.museumMode);
  const heartbeatEnabled = useViewportStore((s) => s.heartbeatEnabled);

  const finishVariant = useSettingsStore((s) => s.finishVariant);
  const gearMaterialVariant = useSettingsStore((s) => s.gearMaterial);

  const finishColors = getFinishColors(finishVariant);
  const brushedTex = useMemo(() => getBrushedMetalTexture(), []);
  const peiTex = useMemo(() => getPeiGrainTexture(), []);

  // Refs for direct 60fps imperative transforms (zero React rerenders per frame!)
  const rootGroupRef = useRef<THREE.Group>(null);
  const hourHandRef = useRef<THREE.Group>(null);
  const minuteHandRef = useRef<THREE.Group>(null);
  const secondHandRef = useRef<THREE.Group>(null);
  const ghostHourRef = useRef<THREE.Group>(null);
  const ghostMinuteRef = useRef<THREE.Group>(null);
  const ghostSecondRef = useRef<THREE.Group>(null);

  const ellSecInRef = useRef<THREE.Mesh>(null);
  const ellSecOutRef = useRef<THREE.Mesh>(null);
  const ellMinInRef = useRef<THREE.Mesh>(null);
  const ellMinOutRef = useRef<THREE.Mesh>(null);
  const ellHrInRef = useRef<THREE.Mesh>(null);
  const ellHrOutRef = useRef<THREE.Mesh>(null);

  const roundGearRefs = useRef<Record<string, THREE.Mesh | null>>({});
  const pulleyDriverRef = useRef<THREE.Mesh>(null);
  const pulleyDrivenRef = useRef<THREE.Mesh>(null);
  const motorShaftRef = useRef<THREE.Mesh>(null);
  const secondRodRef = useRef<THREE.Mesh>(null);
  const minuteTubeRef = useRef<THREE.Mesh>(null);
  const hourTubeRef = useRef<THREE.Mesh>(null);
  const powerPulseRef = useRef<THREE.Mesh>(null);
  const heartbeatGlowRef = useRef<THREE.Mesh>(null);

  const uiSyncTimer = useRef(0);

  // Memoized procedural geometries (disposed cleanly on unmount/param change)
  const geometries = useMemo(() => {
    const outerCase = createOuterCaseGeometry();
    const bezel = createFrontBezelGeometry();
    const crown = createFlutedCrownGeometry();
    const rearCover = createRearCoverGeometry();
    const frontCover = new THREE.CylinderGeometry(121, 121, CASE_SPECS.transparentCoverThicknessMm, 72);
    frontCover.rotateX(Math.PI / 2);
    frontCover.translate(0, 0, 106);

    const lugNE = createSingleLugGeometry(1, 1);
    const lugNW = createSingleLugGeometry(-1, 1);
    const lugSW = createSingleLugGeometry(-1, -1);
    const lugSE = createSingleLugGeometry(1, -1);

    const dialPlate = createDialPlateGeometry();
    const hourHand = createLanceHandGeometry('hour');
    const minuteHand = createLanceHandGeometry('minute');
    const secondHand = createSecondsHandGeometry();
    const hourCW = createCounterweightGeometry('hour');
    const minuteCW = createCounterweightGeometry('minute');
    const secondCW = createCounterweightGeometry('second');

    const backplate = createMainBackplateGeometry();
    const backplateRibs = createBackplateRibsGeometry();
    const bridgeReduction = createBearingBridgeGeometry(5, 'reduction');
    const bridgeElliptical = createBearingBridgeGeometry(5, 'elliptical');
    const bridgeFront = createBearingBridgeGeometry(5, 'front');

    const pulley = createGt2PulleyGeometry(20, MOTOR_SPECS.beltWidthMm, 5);
    const belt = createGt2BeltGeometry(
      MOTOR_SPECS.pulleyPitchDiameterMm * 0.5,
      MOTOR_SPECS.pulleyCentreDistanceMm,
      MOTOR_SPECS.beltWidthMm
    );

    const secondRod = createSolidShaftGeometry(
      COAXIAL_SHAFT_SPECS.secondRod.outerDiameterMm,
      COAXIAL_SHAFT_SPECS.secondRod.nominalLengthMm,
      36
    );
    const minuteTube = createHollowShaftGeometry(
      COAXIAL_SHAFT_SPECS.minuteTube.innerDiameterMm,
      COAXIAL_SHAFT_SPECS.minuteTube.outerDiameterMm,
      COAXIAL_SHAFT_SPECS.minuteTube.nominalLengthMm,
      49
    );
    const hourTube = createHollowShaftGeometry(
      COAXIAL_SHAFT_SPECS.hourTube.innerDiameterMm,
      COAXIAL_SHAFT_SPECS.hourTube.outerDiameterMm,
      COAXIAL_SHAFT_SPECS.hourTube.nominalLengthMm,
      62
    );

    const b623 = createBearingGeometry(
      BEARING_CATALOG['623ZZ'].boreMm,
      BEARING_CATALOG['623ZZ'].odMm,
      BEARING_CATALOG['623ZZ'].widthMm
    );
    const b686 = createBearingGeometry(
      BEARING_CATALOG['686ZZ'].boreMm,
      BEARING_CATALOG['686ZZ'].odMm,
      BEARING_CATALOG['686ZZ'].widthMm
    );
    const b6800 = createBearingGeometry(
      BEARING_CATALOG['6800ZZ'].boreMm,
      BEARING_CATALOG['6800ZZ'].odMm,
      BEARING_CATALOG['6800ZZ'].widthMm
    );
    const b625 = createBearingGeometry(
      BEARING_CATALOG['625ZZ'].boreMm,
      BEARING_CATALOG['625ZZ'].odMm,
      BEARING_CATALOG['625ZZ'].widthMm
    );
    const bush34 = createHollowCylinderGeometry(3, 4, 4, 0);
    const bush68 = createHollowCylinderGeometry(6, 8, 5, 0);

    const r20 = createRoundGearGeometry({ teeth: 20, moduleMm: 1.0, faceWidthMm: 4, boreDiameterMm: 5 });
    const r40 = createRoundGearGeometry({ teeth: 40, moduleMm: 1.0, faceWidthMm: 4, boreDiameterMm: 5 });
    const r60 = createRoundGearGeometry({ teeth: 60, moduleMm: 1.0, faceWidthMm: 4, boreDiameterMm: 5 });
    const r80 = createRoundGearGeometry({ teeth: 80, moduleMm: 1.0, faceWidthMm: 4, boreDiameterMm: 5 });
    const r100 = createRoundGearGeometry({ teeth: 100, moduleMm: 1.0, faceWidthMm: 4, boreDiameterMm: 5 });

    const standoffRod = new THREE.CylinderGeometry(2, 2, 89, 12);
    standoffRod.rotateX(Math.PI / 2);
    standoffRod.translate(0, 0, 44.5);

    const auxShaft5 = createSolidShaftGeometry(5, 96, -20);

    return {
      outerCase,
      bezel,
      crown,
      rearCover,
      frontCover,
      lugNE,
      lugNW,
      lugSW,
      lugSE,
      dialPlate,
      hourHand,
      minuteHand,
      secondHand,
      hourCW,
      minuteCW,
      secondCW,
      backplate,
      backplateRibs,
      bridgeReduction,
      bridgeElliptical,
      bridgeFront,
      pulley,
      belt,
      secondRod,
      minuteTube,
      hourTube,
      b623,
      b686,
      b6800,
      b625,
      bush34,
      bush68,
      r20,
      r40,
      r60,
      r80,
      r100,
      standoffRod,
      auxShaft5,
    };
  }, []);

  useEffect(() => {
    return () => {
      Object.values(geometries).forEach((g) => g.dispose());
    };
  }, [geometries]);

  // Eccentricity-dependent geometries (dial track, warped numerals, elliptical gears)
  const dilatedGeometries = useMemo(() => {
    const dialTrack = createDialTrackGeometry(eccentricity);
    const dialNumerals = createWarpedDialNumeralsGeometry(eccentricity);
    const ellInput = createEllipticalGearGeometry({
      eccentricity,
      toothCount: 40,
      moduleMm: 1.5,
      faceWidthMm: 6,
      boreDiameterMm: 5,
      phaseOffsetPitches: 0,
    });
    const ellOutSecond = createEllipticalGearGeometry({
      eccentricity,
      toothCount: 40,
      moduleMm: 1.5,
      faceWidthMm: 6,
      boreDiameterMm: 3,
      phaseOffsetPitches: 0.5,
    });
    const ellOutMinute = createEllipticalGearGeometry({
      eccentricity,
      toothCount: 40,
      moduleMm: 1.5,
      faceWidthMm: 6,
      boreDiameterMm: 6,
      phaseOffsetPitches: 0.5,
    });
    const ellOutHour = createEllipticalGearGeometry({
      eccentricity,
      toothCount: 40,
      moduleMm: 1.5,
      faceWidthMm: 6,
      boreDiameterMm: 10,
      phaseOffsetPitches: 0.5,
    });
    return {
      dialTrack,
      dialNumerals,
      ellInput,
      ellOutSecond,
      ellOutMinute,
      ellOutHour,
    };
  }, [eccentricity]);

  useEffect(() => {
    return () => {
      Object.values(dilatedGeometries).forEach((g) => g.dispose());
    };
  }, [dilatedGeometries]);

  // 60fps imperative simulation loop
  useFrame((_, delta) => {
    // Handle auto-explode animation smoothly
    if (explodeAnimating !== 'idle') {
      const step = delta * 0.48;
      if (explodeAnimating === 'expanding') {
        const next = explodeAmount + step;
        if (next >= 1) {
          setExplodeAmount(1);
          stopAutoExplode();
        } else {
          setExplodeAmount(next);
        }
      } else {
        const next = explodeAmount - step;
        if (next <= 0) {
          setExplodeAmount(0);
          stopAutoExplode();
        } else {
          setExplodeAmount(next);
        }
      }
    }

    // Slow museum rotation when Component Museum is active
    if (museumMode && rootGroupRef.current) {
      rootGroupRef.current.rotation.y += delta * 0.45;
    } else if (rootGroupRef.current && Math.abs(rootGroupRef.current.rotation.y) > 1e-4) {
      rootGroupRef.current.rotation.y = THREE.MathUtils.lerp(
        rootGroupRef.current.rotation.y,
        0,
        Math.min(1, delta * 8)
      );
    }

    // Advance canonical clock
    let simSec = stepCanonicalClock(delta);
    if (canonicalClock.microstepQuantize) {
      const mot = computeMotorTelemetry(canonicalClock.microstepping, 1);
      simSec = mot.quantizedSecondsTime(simSec);
    }

    const tx = computeFullTransmission(simSec, canonicalClock.eccentricity);

    // Hands & coaxial shafts (CW around +Z is negative rotation.z)
    if (hourHandRef.current) hourHandRef.current.rotation.z = tx.coaxialOutputAnglesRad.hourTube;
    if (minuteHandRef.current) minuteHandRef.current.rotation.z = tx.coaxialOutputAnglesRad.minuteTube;
    if (secondHandRef.current) secondHandRef.current.rotation.z = tx.coaxialOutputAnglesRad.secondRod;

    if (secondRodRef.current) secondRodRef.current.rotation.z = tx.coaxialOutputAnglesRad.secondRod;
    if (minuteTubeRef.current) minuteTubeRef.current.rotation.z = tx.coaxialOutputAnglesRad.minuteTube;
    if (hourTubeRef.current) hourTubeRef.current.rotation.z = tx.coaxialOutputAnglesRad.hourTube;

    // Ghost conventional hands
    if (ghostHourRef.current) ghostHourRef.current.rotation.z = -tx.clock.hour.normalAngleRad;
    if (ghostMinuteRef.current) ghostMinuteRef.current.rotation.z = -tx.clock.minute.normalAngleRad;
    if (ghostSecondRef.current) ghostSecondRef.current.rotation.z = -tx.clock.second.normalAngleRad;

    // Elliptical pairs
    if (ellSecInRef.current) ellSecInRef.current.rotation.z = tx.ellipticalPairs.second.inputGearRotationZ;
    if (ellSecOutRef.current) ellSecOutRef.current.rotation.z = tx.ellipticalPairs.second.outputGearRotationZ;
    if (ellMinInRef.current) ellMinInRef.current.rotation.z = tx.ellipticalPairs.minute.inputGearRotationZ;
    if (ellMinOutRef.current) ellMinOutRef.current.rotation.z = tx.ellipticalPairs.minute.outputGearRotationZ;
    if (ellHrInRef.current) ellHrInRef.current.rotation.z = tx.ellipticalPairs.hour.inputGearRotationZ;
    if (ellHrOutRef.current) ellHrOutRef.current.rotation.z = tx.ellipticalPairs.hour.outputGearRotationZ;

    // Round reduction gears (shared shaft angular velocity + stage meshing phase offset)
    for (const gp of ROUND_GEAR_PLACEMENTS) {
      const mesh = roundGearRefs.current[gp.id];
      if (mesh) {
        mesh.rotation.z = tx.shafts[gp.shaft].angleRad + (ROUND_GEAR_PHASE_OFFSETS[gp.id] ?? 0);
      }
    }

    // Pulleys & motor shaft
    if (motorShaftRef.current) motorShaftRef.current.rotation.z = tx.shafts.MOTOR.angleRad;
    if (pulleyDriverRef.current) pulleyDriverRef.current.rotation.z = tx.shafts.MOTOR.angleRad;
    if (pulleyDrivenRef.current) pulleyDrivenRef.current.rotation.z = tx.shafts.S.angleRad;

    // Power-flow animated energy pulse along transmission
    if (powerPulseRef.current && viewMode === 'powerflow') {
      const phase = (simSec * 0.45) % 1;
      const pts = [
        new THREE.Vector3(SHAFT_COORDINATES.MOTOR.xMm, SHAFT_COORDINATES.MOTOR.yMm, -16),
        new THREE.Vector3(SHAFT_COORDINATES.S.xMm, SHAFT_COORDINATES.S.yMm, -16),
        new THREE.Vector3(SHAFT_COORDINATES.S.xMm, SHAFT_COORDINATES.S.yMm, 43),
        new THREE.Vector3(0, 0, 43),
        new THREE.Vector3(0, 0, 100),
      ];
      const seg = Math.min(pts.length - 2, Math.floor(phase * (pts.length - 1)));
      const localT = phase * (pts.length - 1) - seg;
      powerPulseRef.current.position.lerpVectors(pts[seg], pts[seg + 1], localT);
    }

    // Mechanical heartbeat tied to 1 RPM motor pulse (subtle 1 Hz ring pulse)
    if (heartbeatGlowRef.current && heartbeatEnabled) {
      const pulse = 0.5 + 0.5 * Math.sin(simSec * Math.PI * 2);
      const mat = heartbeatGlowRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = 0.14 + pulse * 0.25;
      const s = 1 + pulse * 0.04;
      heartbeatGlowRef.current.scale.set(s, s, 1);
    }

    // Throttle React telemetry HUD sync to ~10 Hz
    uiSyncTimer.current += delta;
    if (uiSyncTimer.current >= 0.1) {
      uiSyncTimer.current = 0;
      syncUiClockFromCanonical();
    }
  });

  // Compute explosion displacement for a component ID
  const getExplodeOffset = (id: string): [number, number, number] => {
    const meta = COMPONENT_BY_ID[id];
    if (!meta || explodeAmount <= 0) return [0, 0, 0];

    if (explodeSubsystem !== 'all') {
      const cat = meta.category;
      const matches =
        (explodeSubsystem === 'front-case' && (cat === 'Case and Exterior' || cat === 'Rear Housing')) ||
        (explodeSubsystem === 'hands' && cat === 'Hand Assembly') ||
        (explodeSubsystem === 'dial' && id.startsWith('dial-')) ||
        (explodeSubsystem === 'elliptical' && cat === 'Elliptical Transmission') ||
        (explodeSubsystem === 'round-reduction' && cat === 'Round Reduction') ||
        (explodeSubsystem === 'motor-drive' && (cat === 'Motor Assembly' || cat === 'Electronics'));
      if (!matches) return [0, 0, 0];
    }

    const z = meta.explodeOffsetZMm * explodeAmount;
    const rx = (meta.explodeRadialMm?.[0] ?? 0) * explodeAmount;
    const ry = (meta.explodeRadialMm?.[1] ?? 0) * explodeAmount;
    return [rx, ry, z];
  };

  // Helper to check visibility + material overrides for a component
  const getVisualState = (id: string) => {
    if (interactive && hiddenIds.includes(id)) {
      return { visible: false, opacity: 0, transparent: true, wireframe: false, emissive: '#000000', emissiveIntensity: 0 };
    }
    const base = resolveRenderOverrides({
      componentId: id,
      viewMode,
      xrayOpacity,
      powerFlowPath: interactive ? powerFlowPath : 'all',
      selectedId: interactive ? selectedId : null,
      hoveredId: interactive ? hoveredId : null,
      isolatedId: interactive ? isolatedId : null,
      sixtySecondMode: interactive ? sixtySecondMode : false,
    });

    // Stack-up layer highlight from Cross-Section table
    if (interactive && highlightedStackupId) {
      const layer = AXIAL_STACKUP.find((l) => l.id === highlightedStackupId);
      const meta = COMPONENT_BY_ID[id];
      if (layer && meta) {
        const overlaps =
          meta.nominalZRangeMm[1] >= layer.startZMm &&
          meta.nominalZRangeMm[0] <= layer.endZMm;
        if (overlaps) {
          return { ...base, emissive: '#FF6B25', emissiveIntensity: 0.45 };
        }
      }
    }

    return base;
  };

  const handleClick = (id: string) => (e: ThreeEvent<MouseEvent>) => {
    if (!interactive) return;
    e.stopPropagation();
    if (measurementMode) {
      addMeasurementPoint({
        label: COMPONENT_BY_ID[id]?.name ?? id,
        positionMm: [e.point.x, e.point.y, e.point.z],
      });
      return;
    }
    selectComponent(id, e.nativeEvent.shiftKey);
  };

  const handleDoubleClick = (id: string) => (e: ThreeEvent<MouseEvent>) => {
    if (!interactive) return;
    e.stopPropagation();
    selectComponent(id);
    requestFocusComponent(id);
  };

  const handleOver = (id: string) => (e: ThreeEvent<PointerEvent>) => {
    if (!interactive) return;
    e.stopPropagation();
    setHoveredComponent(id);
    document.body.style.cursor = measurementMode ? 'crosshair' : 'pointer';
  };

  const handleOut = () => {
    if (!interactive) return;
    setHoveredComponent(null);
    document.body.style.cursor = 'auto';
  };

  const isClay = viewMode === 'clay';
  const isBlueprint = viewMode === 'blueprint';
  const ellGearMat = getGearMaterialProps(gearMaterialVariant, true);
  const rndGearMat = getGearMaterialProps(gearMaterialVariant, false);

  const makeMatProps = (
    id: string,
    color: string,
    roughness: number,
    metalness: number,
    opts?: {
      bumpMap?: THREE.Texture | null;
      bumpScale?: number;
      extraOpacity?: number;
      forceWireframe?: boolean;
    }
  ) => {
    const v = getVisualState(id);
    const op = v.opacity * (opts?.extraOpacity ?? 1);
    const trans = v.transparent || op < 0.99;
    return {
      color: isClay ? '#9BA0A8' : isBlueprint ? '#55829D' : color,
      roughness: isClay ? 0.85 : roughness,
      metalness: isClay ? 0.05 : metalness,
      transparent: trans,
      opacity: op,
      depthWrite: !trans || op > 0.85,
      wireframe: v.wireframe || Boolean(opts?.forceWireframe),
      emissive: v.emissive,
      emissiveIntensity: v.emissiveIntensity,
      bumpMap: isClay || isBlueprint ? null : (opts?.bumpMap ?? null),
      bumpScale: opts?.bumpScale ?? 0.25,
      clippingPlanes,
      clipShadows: true,
      side: clippingPlanes.length > 0 ? THREE.DoubleSide : THREE.FrontSide,
    };
  };

  // Cinematic plane separation offsets for Scene 05
  const secSpreadZ = -cinematicPlaneSpread * 24;
  const minSpreadZ = 0;
  const hrSpreadZ = cinematicPlaneSpread * 24;

  const dialOpacityMul = cinematicDialOpacity;
  const showDial = dialOpacityMul > 0.02;

  return (
    <group
      ref={(node) => {
        rootGroupRef.current = node;
        if (exportGroupRef) exportGroupRef.current = node;
      }}
      name="TD01_CLOCK_ASSEMBLY"
    >
      {/* 1. FRONT COVER (GLASS) */}
      {getVisualState('front-cover').visible && (
        <mesh
          geometry={geometries.frontCover}
          position={getExplodeOffset('front-cover')}
          onClick={handleClick('front-cover')}
          onDoubleClick={handleDoubleClick('front-cover')}
          onPointerOver={handleOver('front-cover')}
          onPointerOut={handleOut}
        >
          <meshPhysicalMaterial
            color={isClay ? '#9BA0A8' : '#E2E9F0'}
            transparent
            opacity={getVisualState('front-cover').opacity * 0.14 * dialOpacityMul}
            roughness={0.05}
            metalness={0.05}
            reflectivity={0.9}
            depthWrite={false}
            wireframe={getVisualState('front-cover').wireframe}
            clippingPlanes={clippingPlanes}
          />
        </mesh>
      )}

      {/* 2. FRONT BEZEL */}
      {getVisualState('front-bezel').visible && (
        <mesh
          geometry={geometries.bezel}
          position={getExplodeOffset('front-bezel')}
          castShadow
          receiveShadow
          onClick={handleClick('front-bezel')}
          onDoubleClick={handleDoubleClick('front-bezel')}
          onPointerOver={handleOver('front-bezel')}
          onPointerOut={handleOut}
        >
          <meshStandardMaterial
            {...makeMatProps('front-bezel', finishColors.bezelColor, 0.28, 0.88, {
              bumpMap: brushedTex,
              bumpScale: 0.18,
            })}
          />
        </mesh>
      )}

      {/* 3. OUTER CASE, LUGS, CROWN */}
      {getVisualState('outer-case').visible && (
        <mesh
          geometry={geometries.outerCase}
          position={getExplodeOffset('outer-case')}
          castShadow
          receiveShadow
          onClick={handleClick('outer-case')}
          onDoubleClick={handleDoubleClick('outer-case')}
          onPointerOver={handleOver('outer-case')}
          onPointerOut={handleOut}
        >
          <meshStandardMaterial
            {...makeMatProps('outer-case', finishColors.caseColor, 0.34, 0.85, {
              bumpMap: brushedTex,
              bumpScale: 0.22,
            })}
          />
        </mesh>
      )}

      {getVisualState('case-lugs').visible && (
        <group
          position={getExplodeOffset('case-lugs')}
          onClick={handleClick('case-lugs')}
          onDoubleClick={handleDoubleClick('case-lugs')}
          onPointerOver={handleOver('case-lugs')}
          onPointerOut={handleOut}
        >
          {[geometries.lugNE, geometries.lugNW, geometries.lugSW, geometries.lugSE].map((g, i) => (
            <mesh key={i} geometry={g} castShadow receiveShadow>
              <meshStandardMaterial
                {...makeMatProps('case-lugs', finishColors.caseColor, 0.32, 0.86, {
                  bumpMap: brushedTex,
                })}
              />
            </mesh>
          ))}
        </group>
      )}

      {getVisualState('decorative-crown').visible && (
        <mesh
          geometry={geometries.crown}
          position={getExplodeOffset('decorative-crown')}
          castShadow
          onClick={handleClick('decorative-crown')}
          onDoubleClick={handleDoubleClick('decorative-crown')}
          onPointerOver={handleOver('decorative-crown')}
          onPointerOut={handleOut}
        >
          <meshStandardMaterial
            {...makeMatProps(
              'decorative-crown',
              finishVariant === 'gold' ? '#D6BC83' : '#9AA1AA',
              0.22,
              0.92
            )}
          />
        </mesh>
      )}

      {/* 4. DIAL PLATE, TRACK, WARPED NUMERALS */}
      {showDial && getVisualState('dial-plate').visible && (
        <mesh
          geometry={geometries.dialPlate}
          position={getExplodeOffset('dial-plate')}
          receiveShadow
          onClick={handleClick('dial-plate')}
          onDoubleClick={handleDoubleClick('dial-plate')}
          onPointerOver={handleOver('dial-plate')}
          onPointerOut={handleOut}
        >
          <meshStandardMaterial
            {...makeMatProps('dial-plate', finishColors.dialColor, 0.82, 0.08, {
              bumpMap: peiTex,
              bumpScale: 0.35,
              extraOpacity: dialOpacityMul,
            })}
          />
        </mesh>
      )}

      {showDial && getVisualState('dial-track').visible && (
        <mesh
          geometry={dilatedGeometries.dialTrack}
          position={getExplodeOffset('dial-track')}
          onClick={handleClick('dial-track')}
          onDoubleClick={handleDoubleClick('dial-track')}
          onPointerOver={handleOver('dial-track')}
          onPointerOut={handleOut}
        >
          <meshStandardMaterial
            {...makeMatProps('dial-track', finishColors.numeralColor, 0.35, 0.72, {
              extraOpacity: dialOpacityMul,
            })}
          />
        </mesh>
      )}

      {showDial && getVisualState('dial-numerals').visible && (
        <mesh
          geometry={dilatedGeometries.dialNumerals}
          position={getExplodeOffset('dial-numerals')}
          castShadow
          onClick={handleClick('dial-numerals')}
          onDoubleClick={handleDoubleClick('dial-numerals')}
          onPointerOver={handleOver('dial-numerals')}
          onPointerOut={handleOut}
        >
          <meshStandardMaterial
            {...makeMatProps('dial-numerals', finishColors.numeralColor, 0.25, 0.82, {
              extraOpacity: dialOpacityMul,
            })}
          />
        </mesh>
      )}

      {/* TIME DISTORTION OVERLAY (compressed upper / stretched lower perimeter arcs) */}
      {distortionOverlay && (
        <group position={[0, 0, 92.8]}>
          {/* Compressed upper sector (-60 deg to +60 deg around 12) */}
          <mesh rotation={[0, 0, Math.PI / 6]}>
            <ringGeometry args={[119, 123, 48, 1, 0, (Math.PI * 2) / 3]} />
            <meshBasicMaterial color="#7198AE" transparent opacity={0.45} side={THREE.DoubleSide} />
          </mesh>
          {/* Stretched lower sector (around 6) */}
          <mesh rotation={[0, 0, (Math.PI * 7) / 6]}>
            <ringGeometry args={[119, 123, 48, 1, 0, (Math.PI * 2) / 3]} />
            <meshBasicMaterial color="#FF7020" transparent opacity={0.55} side={THREE.DoubleSide} />
          </mesh>
        </group>
      )}

      {/* 5. THREE HANDS & COUNTERWEIGHTS */}
      {/* Hour Hand (Z = 94..95.2) */}
      <group
        ref={hourHandRef}
        position={[
          getExplodeOffset('hour-hand')[0],
          getExplodeOffset('hour-hand')[1],
          94 + getExplodeOffset('hour-hand')[2],
        ]}
      >
        {getVisualState('hour-hand').visible && (
          <mesh
            geometry={geometries.hourHand}
            castShadow
            onClick={handleClick('hour-hand')}
            onDoubleClick={handleDoubleClick('hour-hand')}
            onPointerOver={handleOver('hour-hand')}
            onPointerOut={handleOut}
          >
            <meshStandardMaterial
              {...makeMatProps('hour-hand', finishColors.handColor, 0.24, 0.90)}
            />
          </mesh>
        )}
        {getVisualState('hour-counterweight').visible && (
          <mesh
            geometry={geometries.hourCW}
            castShadow
            onClick={handleClick('hour-counterweight')}
            onDoubleClick={handleDoubleClick('hour-counterweight')}
            onPointerOver={handleOver('hour-counterweight')}
            onPointerOut={handleOut}
          >
            <meshStandardMaterial
              {...makeMatProps('hour-counterweight', finishColors.counterweightColor, 0.26, 0.88)}
            />
          </mesh>
        )}
      </group>

      {/* Minute Hand (Z = 97..98.2) */}
      <group
        ref={minuteHandRef}
        position={[
          getExplodeOffset('minute-hand')[0],
          getExplodeOffset('minute-hand')[1],
          97 + getExplodeOffset('minute-hand')[2],
        ]}
      >
        {getVisualState('minute-hand').visible && (
          <mesh
            geometry={geometries.minuteHand}
            castShadow
            onClick={handleClick('minute-hand')}
            onDoubleClick={handleDoubleClick('minute-hand')}
            onPointerOver={handleOver('minute-hand')}
            onPointerOut={handleOut}
          >
            <meshStandardMaterial
              {...makeMatProps('minute-hand', finishColors.handColor, 0.22, 0.92)}
            />
          </mesh>
        )}
        {getVisualState('minute-counterweight').visible && (
          <mesh
            geometry={geometries.minuteCW}
            castShadow
            onClick={handleClick('minute-counterweight')}
            onDoubleClick={handleDoubleClick('minute-counterweight')}
            onPointerOver={handleOver('minute-counterweight')}
            onPointerOut={handleOut}
          >
            <meshStandardMaterial
              {...makeMatProps('minute-counterweight', finishColors.counterweightColor, 0.26, 0.88)}
            />
          </mesh>
        )}
      </group>

      {/* Seconds Hand (Z = 100..100.8) */}
      <group
        ref={secondHandRef}
        position={[
          getExplodeOffset('second-hand')[0],
          getExplodeOffset('second-hand')[1],
          100 + getExplodeOffset('second-hand')[2],
        ]}
      >
        {getVisualState('second-hand').visible && (
          <mesh
            geometry={geometries.secondHand}
            castShadow
            onClick={handleClick('second-hand')}
            onDoubleClick={handleDoubleClick('second-hand')}
            onPointerOver={handleOver('second-hand')}
            onPointerOut={handleOut}
          >
            <meshStandardMaterial
              {...makeMatProps('second-hand', finishColors.secondHandColor, 0.30, 0.65)}
            />
          </mesh>
        )}
        {getVisualState('second-counterweight').visible && (
          <mesh
            geometry={geometries.secondCW}
            castShadow
            onClick={handleClick('second-counterweight')}
            onDoubleClick={handleDoubleClick('second-counterweight')}
            onPointerOver={handleOver('second-counterweight')}
            onPointerOut={handleOut}
          >
            <meshStandardMaterial
              {...makeMatProps('second-counterweight', finishColors.counterweightColor, 0.28, 0.85)}
            />
          </mesh>
        )}
      </group>

      {/* GHOST CONVENTIONAL CLOCK HANDS (shown in Ghost mode or 60-second mode) */}
      {(viewMode === 'ghost' || sixtySecondMode) && (
        <group position={[0, 0, 102]}>
          {viewMode === 'ghost' && (
            <>
              <group ref={ghostHourRef}>
                <mesh geometry={geometries.hourHand}>
                  <meshBasicMaterial color="#7198AE" transparent opacity={0.28} depthWrite={false} />
                </mesh>
              </group>
              <group ref={ghostMinuteRef}>
                <mesh geometry={geometries.minuteHand}>
                  <meshBasicMaterial color="#7198AE" transparent opacity={0.28} depthWrite={false} />
                </mesh>
              </group>
            </>
          )}
          <group ref={ghostSecondRef}>
            <mesh geometry={geometries.secondHand}>
              <meshBasicMaterial color="#7198AE" transparent opacity={0.42} depthWrite={false} />
            </mesh>
          </group>
        </group>
      )}

      {/* 6. COAXIAL CONCENTRIC SHAFTS (Axis C) */}
      {getVisualState('second-rod').visible && (
        <mesh
          ref={secondRodRef}
          geometry={geometries.secondRod}
          position={getExplodeOffset('second-rod')}
          onClick={handleClick('second-rod')}
          onDoubleClick={handleDoubleClick('second-rod')}
          onPointerOver={handleOver('second-rod')}
          onPointerOut={handleOut}
        >
          <meshStandardMaterial
            {...makeMatProps('second-rod', '#DCE2E8', 0.18, 0.94)}
          />
        </mesh>
      )}

      {getVisualState('minute-tube').visible && (
        <mesh
          ref={minuteTubeRef}
          geometry={geometries.minuteTube}
          position={getExplodeOffset('minute-tube')}
          onClick={handleClick('minute-tube')}
          onDoubleClick={handleDoubleClick('minute-tube')}
          onPointerOver={handleOver('minute-tube')}
          onPointerOut={handleOut}
        >
          <meshStandardMaterial
            {...makeMatProps('minute-tube', '#7198AE', 0.24, 0.86)}
          />
        </mesh>
      )}

      {getVisualState('hour-tube').visible && (
        <mesh
          ref={hourTubeRef}
          geometry={geometries.hourTube}
          position={getExplodeOffset('hour-tube')}
          onClick={handleClick('hour-tube')}
          onDoubleClick={handleDoubleClick('hour-tube')}
          onPointerOver={handleOver('hour-tube')}
          onPointerOut={handleOut}
        >
          <meshStandardMaterial
            {...makeMatProps('hour-tube', '#B28A45', 0.26, 0.88)}
          />
        </mesh>
      )}

      {/* 7. SIX ELLIPTICAL GEARS (3 Independent Planes) */}
      {/* Second Elliptical Pair (Z = 40..46): S -> C */}
      {getVisualState('elliptical-second-in').visible && (
        <mesh
          ref={ellSecInRef}
          geometry={dilatedGeometries.ellInput}
          position={[
            SHAFT_COORDINATES.S.xMm + getExplodeOffset('elliptical-second-in')[0],
            SHAFT_COORDINATES.S.yMm + getExplodeOffset('elliptical-second-in')[1],
            40 + getExplodeOffset('elliptical-second-in')[2] + secSpreadZ,
          ]}
          castShadow
          receiveShadow
          onClick={handleClick('elliptical-second-in')}
          onDoubleClick={handleDoubleClick('elliptical-second-in')}
          onPointerOver={handleOver('elliptical-second-in')}
          onPointerOut={handleOut}
        >
          <meshStandardMaterial
            {...makeMatProps(
              'elliptical-second-in',
              ellGearMat.color,
              ellGearMat.roughness,
              ellGearMat.metalness,
              { extraOpacity: ellGearMat.opacity, forceWireframe: ellGearMat.wireframe }
            )}
          />
        </mesh>
      )}
      {getVisualState('elliptical-second-out').visible && (
        <mesh
          ref={ellSecOutRef}
          geometry={dilatedGeometries.ellOutSecond}
          position={[
            getExplodeOffset('elliptical-second-out')[0],
            getExplodeOffset('elliptical-second-out')[1],
            40 + getExplodeOffset('elliptical-second-out')[2] + secSpreadZ,
          ]}
          castShadow
          receiveShadow
          onClick={handleClick('elliptical-second-out')}
          onDoubleClick={handleDoubleClick('elliptical-second-out')}
          onPointerOver={handleOver('elliptical-second-out')}
          onPointerOut={handleOut}
        >
          <meshStandardMaterial
            {...makeMatProps(
              'elliptical-second-out',
              ellGearMat.color,
              ellGearMat.roughness,
              ellGearMat.metalness,
              { extraOpacity: ellGearMat.opacity, forceWireframe: ellGearMat.wireframe }
            )}
          />
        </mesh>
      )}

      {/* Minute Elliptical Pair (Z = 53..59): M -> C */}
      {getVisualState('elliptical-minute-in').visible && (
        <mesh
          ref={ellMinInRef}
          geometry={dilatedGeometries.ellInput}
          position={[
            SHAFT_COORDINATES.M.xMm + getExplodeOffset('elliptical-minute-in')[0],
            SHAFT_COORDINATES.M.yMm + getExplodeOffset('elliptical-minute-in')[1],
            53 + getExplodeOffset('elliptical-minute-in')[2] + minSpreadZ,
          ]}
          castShadow
          receiveShadow
          onClick={handleClick('elliptical-minute-in')}
          onDoubleClick={handleDoubleClick('elliptical-minute-in')}
          onPointerOver={handleOver('elliptical-minute-in')}
          onPointerOut={handleOut}
        >
          <meshStandardMaterial
            {...makeMatProps(
              'elliptical-minute-in',
              ellGearMat.color,
              ellGearMat.roughness,
              ellGearMat.metalness,
              { extraOpacity: ellGearMat.opacity, forceWireframe: ellGearMat.wireframe }
            )}
          />
        </mesh>
      )}
      {getVisualState('elliptical-minute-out').visible && (
        <mesh
          ref={ellMinOutRef}
          geometry={dilatedGeometries.ellOutMinute}
          position={[
            getExplodeOffset('elliptical-minute-out')[0],
            getExplodeOffset('elliptical-minute-out')[1],
            53 + getExplodeOffset('elliptical-minute-out')[2] + minSpreadZ,
          ]}
          castShadow
          receiveShadow
          onClick={handleClick('elliptical-minute-out')}
          onDoubleClick={handleDoubleClick('elliptical-minute-out')}
          onPointerOver={handleOver('elliptical-minute-out')}
          onPointerOut={handleOut}
        >
          <meshStandardMaterial
            {...makeMatProps(
              'elliptical-minute-out',
              ellGearMat.color,
              ellGearMat.roughness,
              ellGearMat.metalness,
              { extraOpacity: ellGearMat.opacity, forceWireframe: ellGearMat.wireframe }
            )}
          />
        </mesh>
      )}

      {/* Hour Elliptical Pair (Z = 66..72): H -> C */}
      {getVisualState('elliptical-hour-in').visible && (
        <mesh
          ref={ellHrInRef}
          geometry={dilatedGeometries.ellInput}
          position={[
            SHAFT_COORDINATES.H.xMm + getExplodeOffset('elliptical-hour-in')[0],
            SHAFT_COORDINATES.H.yMm + getExplodeOffset('elliptical-hour-in')[1],
            66 + getExplodeOffset('elliptical-hour-in')[2] + hrSpreadZ,
          ]}
          castShadow
          receiveShadow
          onClick={handleClick('elliptical-hour-in')}
          onDoubleClick={handleDoubleClick('elliptical-hour-in')}
          onPointerOver={handleOver('elliptical-hour-in')}
          onPointerOut={handleOut}
        >
          <meshStandardMaterial
            {...makeMatProps(
              'elliptical-hour-in',
              ellGearMat.color,
              ellGearMat.roughness,
              ellGearMat.metalness,
              { extraOpacity: ellGearMat.opacity, forceWireframe: ellGearMat.wireframe }
            )}
          />
        </mesh>
      )}
      {getVisualState('elliptical-hour-out').visible && (
        <mesh
          ref={ellHrOutRef}
          geometry={dilatedGeometries.ellOutHour}
          position={[
            getExplodeOffset('elliptical-hour-out')[0],
            getExplodeOffset('elliptical-hour-out')[1],
            66 + getExplodeOffset('elliptical-hour-out')[2] + hrSpreadZ,
          ]}
          castShadow
          receiveShadow
          onClick={handleClick('elliptical-hour-out')}
          onDoubleClick={handleDoubleClick('elliptical-hour-out')}
          onPointerOver={handleOver('elliptical-hour-out')}
          onPointerOut={handleOut}
        >
          <meshStandardMaterial
            {...makeMatProps(
              'elliptical-hour-out',
              ellGearMat.color,
              ellGearMat.roughness,
              ellGearMat.metalness,
              { extraOpacity: ellGearMat.opacity, forceWireframe: ellGearMat.wireframe }
            )}
          />
        </mesh>
      )}

      {/* 8. TWELVE ROUND REDUCTION GEARS (Planes P1, P2, P3) */}
      {ROUND_GEAR_PLACEMENTS.map((gp) => {
        if (!getVisualState(gp.id).visible) return null;
        const coord = SHAFT_COORDINATES[gp.shaft];
        const ex = getExplodeOffset(gp.id);
        const geom =
          gp.teeth === 20
            ? geometries.r20
            : gp.teeth === 40
              ? geometries.r40
              : gp.teeth === 60
                ? geometries.r60
                : gp.teeth === 80
                  ? geometries.r80
                  : geometries.r100;

        return (
          <mesh
            key={gp.id}
            ref={(m) => {
              roundGearRefs.current[gp.id] = m;
            }}
            geometry={geom}
            position={[coord.xMm + ex[0], coord.yMm + ex[1], PLANE_Z[gp.plane] + ex[2]]}
            castShadow
            receiveShadow
            onClick={handleClick(gp.id)}
            onDoubleClick={handleDoubleClick(gp.id)}
            onPointerOver={handleOver(gp.id)}
            onPointerOut={handleOut}
          >
            <meshStandardMaterial
              {...makeMatProps(
                gp.id,
                rndGearMat.color,
                rndGearMat.roughness,
                rndGearMat.metalness,
                { extraOpacity: rndGearMat.opacity, forceWireframe: rndGearMat.wireframe }
              )}
            />
          </mesh>
        );
      })}

      {/* 9. MAIN BACKPLATE & STRUCTURAL BRIDGES */}
      {getVisualState('main-backplate').visible && (
        <group
          position={getExplodeOffset('main-backplate')}
          onClick={handleClick('main-backplate')}
          onDoubleClick={handleDoubleClick('main-backplate')}
          onPointerOver={handleOver('main-backplate')}
          onPointerOut={handleOut}
        >
          <mesh geometry={geometries.backplate} receiveShadow castShadow>
            <meshStandardMaterial
              {...makeMatProps('main-backplate', '#252930', 0.52, 0.45)}
            />
          </mesh>
          <mesh geometry={geometries.backplateRibs} position={[0, 0, -4]}>
            <meshStandardMaterial
              {...makeMatProps('main-backplate', '#303640', 0.48, 0.55)}
            />
          </mesh>
        </group>
      )}

      {getVisualState('bearing-bridges').visible && (
        <group
          position={getExplodeOffset('bearing-bridges')}
          onClick={handleClick('bearing-bridges')}
          onDoubleClick={handleDoubleClick('bearing-bridges')}
          onPointerOver={handleOver('bearing-bridges')}
          onPointerOut={handleOut}
        >
          {[12, 23, 34].map((z) => (
            <mesh key={`red-${z}`} geometry={geometries.bridgeReduction} position={[0, 0, z]}>
              <meshStandardMaterial
                {...makeMatProps('bearing-bridges', '#2D323A', 0.55, 0.35)}
              />
            </mesh>
          ))}
          {[47, 60, 73].map((z) => (
            <mesh key={`ell-${z}`} geometry={geometries.bridgeElliptical} position={[0, 0, z]}>
              <meshStandardMaterial
                {...makeMatProps('bearing-bridges', '#333942', 0.50, 0.40)}
              />
            </mesh>
          ))}
          <mesh geometry={geometries.bridgeFront} position={[0, 0, 82]}>
            <meshStandardMaterial
              {...makeMatProps('bearing-bridges', '#3A404B', 0.42, 0.52)}
            />
          </mesh>
        </group>
      )}

      {getVisualState('structural-standoffs').visible && (
        <group
          position={getExplodeOffset('structural-standoffs')}
          onClick={handleClick('structural-standoffs')}
          onDoubleClick={handleDoubleClick('structural-standoffs')}
          onPointerOver={handleOver('structural-standoffs')}
          onPointerOut={handleOut}
        >
          {STANDOFF_POSITIONS_MM.map((st) => (
            <mesh key={st.id} geometry={geometries.standoffRod} position={[st.xMm, st.yMm, 0]}>
              <meshStandardMaterial
                {...makeMatProps('structural-standoffs', '#B8BEC6', 0.25, 0.90)}
              />
            </mesh>
          ))}
        </group>
      )}

      {/* 10. INPUT & COMPOUND SHAFTS */}
      {getVisualState('input-compound-shafts').visible && (
        <group
          position={getExplodeOffset('input-compound-shafts')}
          onClick={handleClick('input-compound-shafts')}
          onDoubleClick={handleDoubleClick('input-compound-shafts')}
          onPointerOver={handleOver('input-compound-shafts')}
          onPointerOut={handleOut}
        >
          {(['S', 'M', 'H', 'A', 'B', 'D', 'E'] as const).map((sid) => (
            <mesh
              key={sid}
              geometry={geometries.auxShaft5}
              position={[SHAFT_COORDINATES[sid].xMm, SHAFT_COORDINATES[sid].yMm, 0]}
            >
              <meshStandardMaterial
                {...makeMatProps('input-compound-shafts', '#CFD5DC', 0.20, 0.94)}
              />
            </mesh>
          ))}
        </group>
      )}

      {/* 11. BEARINGS & BUSHINGS */}
      {getVisualState('bearings-set').visible && (
        <group
          position={getExplodeOffset('bearings-set')}
          onClick={handleClick('bearings-set')}
          onDoubleClick={handleDoubleClick('bearings-set')}
          onPointerOver={handleOver('bearings-set')}
          onPointerOut={handleOut}
        >
          {/* Coaxial external bearings */}
          <mesh geometry={geometries.b623} position={[0, 0, 36]}>
            <meshStandardMaterial {...makeMatProps('bearings-set', '#DDE2E8', 0.16, 0.95)} />
          </mesh>
          <mesh geometry={geometries.b686} position={[0, 0, 48]}>
            <meshStandardMaterial {...makeMatProps('bearings-set', '#DDE2E8', 0.16, 0.95)} />
          </mesh>
          <mesh geometry={geometries.b6800} position={[0, 0, 82]}>
            <meshStandardMaterial {...makeMatProps('bearings-set', '#DDE2E8', 0.16, 0.95)} />
          </mesh>
          {/* Nested sleeve bushings */}
          <mesh geometry={geometries.bush34} position={[0, 0, 50]}>
            <meshStandardMaterial {...makeMatProps('bearings-set', '#C69D52', 0.35, 0.7)} />
          </mesh>
          <mesh geometry={geometries.bush68} position={[0, 0, 62]}>
            <meshStandardMaterial {...makeMatProps('bearings-set', '#C69D52', 0.35, 0.7)} />
          </mesh>
          {/* 625ZZ bearings on backplate & front bridges */}
          {(['S', 'M', 'H', 'A', 'B', 'D', 'E'] as const).map((sid) => (
            <React.Fragment key={sid}>
              <mesh
                geometry={geometries.b625}
                position={[SHAFT_COORDINATES[sid].xMm, SHAFT_COORDINATES[sid].yMm, 1]}
              >
                <meshStandardMaterial {...makeMatProps('bearings-set', '#DDE2E8', 0.16, 0.95)} />
              </mesh>
              <mesh
                geometry={geometries.b625}
                position={[SHAFT_COORDINATES[sid].xMm, SHAFT_COORDINATES[sid].yMm, 34]}
              >
                <meshStandardMaterial {...makeMatProps('bearings-set', '#DDE2E8', 0.16, 0.95)} />
              </mesh>
            </React.Fragment>
          ))}
        </group>
      )}

      {/* 12. MOTOR, BRACKET, PULLEYS, GT2 BELT */}
      {getVisualState('stepper-motor').visible && (
        <group
          position={[
            SHAFT_COORDINATES.MOTOR.xMm + getExplodeOffset('stepper-motor')[0],
            SHAFT_COORDINATES.MOTOR.yMm + getExplodeOffset('stepper-motor')[1],
            -16.5 + getExplodeOffset('stepper-motor')[2],
          ]}
          onClick={handleClick('stepper-motor')}
          onDoubleClick={handleDoubleClick('stepper-motor')}
          onPointerOver={handleOver('stepper-motor')}
          onPointerOut={handleOut}
        >
          <mesh castShadow>
            <boxGeometry args={[42, 42, 23]} />
            <meshStandardMaterial {...makeMatProps('stepper-motor', '#1B1E23', 0.52, 0.45)} />
          </mesh>
          <mesh position={[0, 0, 12.2]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[11.1, 11.1, 2, 32]} />
            <meshStandardMaterial {...makeMatProps('stepper-motor', '#AEB5BE', 0.25, 0.9)} />
          </mesh>
          <mesh ref={motorShaftRef} position={[0, 0, 2]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[2.5, 2.5, 22, 16]} />
            <meshStandardMaterial {...makeMatProps('stepper-motor', '#DDE2E8', 0.18, 0.94)} />
          </mesh>
          {/* Subtle 1 Hz mechanical heartbeat ring */}
          {heartbeatEnabled && (
            <mesh ref={heartbeatGlowRef} position={[0, 0, -12]}>
              <ringGeometry args={[16, 18.5, 36]} />
              <meshBasicMaterial color="#FF7020" transparent opacity={0.2} side={THREE.DoubleSide} />
            </mesh>
          )}
        </group>
      )}

      {getVisualState('motor-bracket').visible && (
        <mesh
          position={[
            SHAFT_COORDINATES.MOTOR.xMm + getExplodeOffset('motor-bracket')[0],
            SHAFT_COORDINATES.MOTOR.yMm + getExplodeOffset('motor-bracket')[1],
            -2.5 + getExplodeOffset('motor-bracket')[2],
          ]}
          onClick={handleClick('motor-bracket')}
          onDoubleClick={handleDoubleClick('motor-bracket')}
          onPointerOver={handleOver('motor-bracket')}
          onPointerOut={handleOut}
        >
          <boxGeometry args={[52, 52, 5]} />
          <meshStandardMaterial {...makeMatProps('motor-bracket', '#363C45', 0.46, 0.5)} />
        </mesh>
      )}

      {getVisualState('pulley-driver').visible && (
        <mesh
          ref={pulleyDriverRef}
          geometry={geometries.pulley}
          position={[
            SHAFT_COORDINATES.MOTOR.xMm + getExplodeOffset('pulley-driver')[0],
            SHAFT_COORDINATES.MOTOR.yMm + getExplodeOffset('pulley-driver')[1],
            -16 + getExplodeOffset('pulley-driver')[2],
          ]}
          onClick={handleClick('pulley-driver')}
          onDoubleClick={handleDoubleClick('pulley-driver')}
          onPointerOver={handleOver('pulley-driver')}
          onPointerOut={handleOut}
        >
          <meshStandardMaterial {...makeMatProps('pulley-driver', '#C2C8D0', 0.25, 0.90)} />
        </mesh>
      )}

      {getVisualState('pulley-driven').visible && (
        <mesh
          ref={pulleyDrivenRef}
          geometry={geometries.pulley}
          position={[
            SHAFT_COORDINATES.S.xMm + getExplodeOffset('pulley-driven')[0],
            SHAFT_COORDINATES.S.yMm + getExplodeOffset('pulley-driven')[1],
            -16 + getExplodeOffset('pulley-driven')[2],
          ]}
          onClick={handleClick('pulley-driven')}
          onDoubleClick={handleDoubleClick('pulley-driven')}
          onPointerOver={handleOver('pulley-driven')}
          onPointerOut={handleOut}
        >
          <meshStandardMaterial {...makeMatProps('pulley-driven', '#C2C8D0', 0.25, 0.90)} />
        </mesh>
      )}

      {getVisualState('timing-belt').visible && (
        <mesh
          geometry={geometries.belt}
          position={[
            SHAFT_COORDINATES.S.xMm + getExplodeOffset('timing-belt')[0],
            -25 + getExplodeOffset('timing-belt')[1],
            -16 + getExplodeOffset('timing-belt')[2],
          ]}
          onClick={handleClick('timing-belt')}
          onDoubleClick={handleDoubleClick('timing-belt')}
          onPointerOver={handleOver('timing-belt')}
          onPointerOut={handleOut}
        >
          <meshStandardMaterial {...makeMatProps('timing-belt', '#16181C', 0.85, 0.05)} />
        </mesh>
      )}

      {/* 13. ELECTRONICS PCB, HALL SENSORS, POWER CABLE */}
      {getVisualState('electronics-board').visible && (
        <group
          position={[
            -40 + getExplodeOffset('electronics-board')[0],
            -44 + getExplodeOffset('electronics-board')[1],
            -18 + getExplodeOffset('electronics-board')[2],
          ]}
          onClick={handleClick('electronics-board')}
          onDoubleClick={handleDoubleClick('electronics-board')}
          onPointerOver={handleOver('electronics-board')}
          onPointerOut={handleOut}
        >
          <mesh>
            <boxGeometry args={[92, 54, 2]} />
            <meshStandardMaterial {...makeMatProps('electronics-board', '#13221C', 0.55, 0.25)} />
          </mesh>
          {/* ESP32 */}
          <mesh position={[-22, 6, 3.5]}>
            <boxGeometry args={[26, 18, 5]} />
            <meshStandardMaterial {...makeMatProps('electronics-board', '#8E949C', 0.3, 0.8)} />
          </mesh>
          {/* TMC2209 + heatsink */}
          <mesh position={[12, 8, 5]}>
            <boxGeometry args={[15, 20, 8]} />
            <meshStandardMaterial {...makeMatProps('electronics-board', '#7198AE', 0.25, 0.85)} />
          </mesh>
          {/* DS3231 RTC + CR2032 */}
          <mesh position={[-18, -14, 3.5]}>
            <cylinderGeometry args={[10, 10, 4, 24]} />
            <meshStandardMaterial {...makeMatProps('electronics-board', '#C8CDD4', 0.2, 0.9)} />
          </mesh>
          {/* 5V Buck */}
          <mesh position={[24, -12, 3.5]}>
            <boxGeometry args={[18, 12, 5]} />
            <meshStandardMaterial {...makeMatProps('electronics-board', '#282E36', 0.5, 0.3)} />
          </mesh>
        </group>
      )}

      {getVisualState('hall-sensors').visible && (
        <group
          position={getExplodeOffset('hall-sensors')}
          onClick={handleClick('hall-sensors')}
          onDoubleClick={handleDoubleClick('hall-sensors')}
          onPointerOver={handleOver('hall-sensors')}
          onPointerOut={handleOut}
        >
          {[
            [SHAFT_COORDINATES.S.xMm, 26, 43],
            [0, SHAFT_COORDINATES.M.yMm + 26, 56],
            [SHAFT_COORDINATES.H.xMm, 26, 69],
          ].map(([hx, hy, hz], idx) => (
            <mesh key={idx} position={[hx, hy, hz]}>
              <boxGeometry args={[5, 5, 3]} />
              <meshStandardMaterial {...makeMatProps('hall-sensors', '#FF7020', 0.35, 0.4)} />
            </mesh>
          ))}
        </group>
      )}

      {getVisualState('power-cable').visible && (
        <mesh
          position={[
            0 + getExplodeOffset('power-cable')[0],
            -118 + getExplodeOffset('power-cable')[1],
            -22 + getExplodeOffset('power-cable')[2],
          ]}
          rotation={[Math.PI / 2, 0, 0]}
          onClick={handleClick('power-cable')}
          onDoubleClick={handleDoubleClick('power-cable')}
          onPointerOver={handleOver('power-cable')}
          onPointerOut={handleOut}
        >
          <cylinderGeometry args={[4, 4, 24, 16]} />
          <meshStandardMaterial {...makeMatProps('power-cable', '#1A1D22', 0.7, 0.2)} />
        </mesh>
      )}

      {/* 14. REAR COVER */}
      {getVisualState('rear-cover').visible && (
        <mesh
          geometry={geometries.rearCover}
          position={getExplodeOffset('rear-cover')}
          receiveShadow
          onClick={handleClick('rear-cover')}
          onDoubleClick={handleDoubleClick('rear-cover')}
          onPointerOver={handleOver('rear-cover')}
          onPointerOut={handleOut}
        >
          <meshStandardMaterial
            {...makeMatProps('rear-cover', '#1C2026', 0.58, 0.35)}
          />
        </mesh>
      )}

      {/* EXPLODED VIEW DASHED AXIAL GUIDE LINES */}
      {explodeAmount > 0.02 && (
        <group>
          {(['C', 'S', 'M', 'H'] as const).map((sid) => {
            const p = SHAFT_COORDINATES[sid];
            return (
              <Line
                key={sid}
                points={[
                  [p.xMm, p.yMm, -90 * explodeAmount - 30],
                  [p.xMm, p.yMm, 165 * explodeAmount + 100],
                ]}
                color="#7198AE"
                lineWidth={1}
                dashed
                dashSize={6}
                gapSize={4}
                transparent
                opacity={0.5}
              />
            );
          })}
        </group>
      )}

      {/* POWER FLOW ANIMATED ORANGE TRACE */}
      {viewMode === 'powerflow' && (
        <group>
          <Line
            points={[
              [SHAFT_COORDINATES.MOTOR.xMm, SHAFT_COORDINATES.MOTOR.yMm, -16],
              [SHAFT_COORDINATES.S.xMm, SHAFT_COORDINATES.S.yMm, -16],
              [SHAFT_COORDINATES.S.xMm, SHAFT_COORDINATES.S.yMm, 43],
              [0, 0, 43],
              [0, 0, 100],
            ]}
            color="#FF7020"
            lineWidth={2}
            transparent
            opacity={0.75}
          />
          <mesh ref={powerPulseRef}>
            <sphereGeometry args={[3.4, 16, 16]} />
            <meshBasicMaterial color="#FF7020" />
          </mesh>
        </group>
      )}
    </group>
  );
};
