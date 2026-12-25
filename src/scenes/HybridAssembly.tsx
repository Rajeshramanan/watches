import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, ThreeEvent } from '@react-three/fiber';
import { Line } from '@react-three/drei';
import { BASELINE_ELLIPSE_GEAR_SPECS, BEARING_CATALOG, CASE_SPECS, RenderViewMode } from '../data/clockSpecifications';
import { computeHybridMotorCoords, HYBRID_ARCHITECTURE } from '../architectures/hybrid/hybridArchitecture';
import { canonicalClock, stepCanonicalClock } from '../simulation/simulationClock';
import { computeHybridTransmission } from '../simulation/hybridTransmission';
import { computeOpenHeartEnvelope } from '../simulation/openHeartEnvelope';
import { buildPitchEllipseArcTable } from '../simulation/ellipseMath';
import { createEllipticalGearGeometry } from '../geometry/ellipticalGear';
import { createRoundGearGeometry } from '../geometry/roundGear';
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
  createOpenHeartApertureTrimGeometry,
  createOpenHeartDialPlateGeometry,
  createOuterCaseGeometry,
  createRearCoverGeometry,
  createSingleLugGeometry,
  createSkeletonDialPlateGeometry,
} from '../geometry/caseGeometry';
import {
  createChamberPartitionGeometry,
  createFrontMovementBridgeGeometry,
  createHybridBackplateGeometry,
} from '../geometry/backplateGeometry';
import { createBearingGeometry, createHollowCylinderGeometry } from '../geometry/bearingGeometry';
import { createHollowShaftGeometry, createSolidShaftGeometry } from '../geometry/shaftGeometry';
import { useAssemblyStore } from '../stores/assemblyStore';
import { useViewportStore } from '../stores/viewportStore';
import { useSettingsStore } from '../stores/settingsStore';
import { useSimulationStore } from '../stores/simulationStore';
import { useArchitectureStore } from '../stores/architectureStore';
import {
  getBridgeFinishProps,
  getBrushedMetalTexture,
  getEllipticalFinishProps,
  getFinishColors,
  getGearMaterialProps,
  getPeiGrainTexture,
  resolveRenderOverrides,
} from './materials';

const COMP_BY_ID = Object.fromEntries(HYBRID_ARCHITECTURE.components.map((c) => [c.id, c]));

interface HybridAssemblyProps {
  clippingPlanes?: THREE.Plane[];
  exportGroupRef?: React.RefObject<THREE.Group | null>;
  overrideViewMode?: RenderViewMode;
  overrideExplode?: number;
  interactive?: boolean;
  /** Align front dial to Z=89 (+60 mm offset) so A and B share exact front dial plane. */
  zShiftMm?: number;
}

export const HybridAssembly: React.FC<HybridAssemblyProps> = ({
  clippingPlanes = [],
  exportGroupRef,
  overrideViewMode,
  overrideExplode,
  interactive = true,
  zShiftMm = 60,
}) => {
  const eccentricity = useSimulationStore((s) => s.eccentricity);
  const syncUiClockFromCanonical = useSimulationStore((s) => s.syncUiClockFromCanonical);

  const selectedId = useAssemblyStore((s) => s.selectedComponentId);
  const hoveredId = useAssemblyStore((s) => s.hoveredComponentId);
  const hiddenIds = useAssemblyStore((s) => s.hiddenComponentIds);
  const isolatedId = useAssemblyStore((s) => s.isolatedComponentId);
  const storeExplode = useAssemblyStore((s) => s.explodeAmount);
  const selectComponent = useAssemblyStore((s) => s.selectComponent);
  const setHoveredComponent = useAssemblyStore((s) => s.setHoveredComponent);
  const requestFocusComponent = useAssemblyStore((s) => s.requestFocusComponent);
  const powerFlowPath = useAssemblyStore((s) => s.powerFlowPath);
  const highlightedStackupId = useAssemblyStore((s) => s.highlightedStackupId);

  const storeViewMode = useViewportStore((s) => s.viewMode);
  const xrayOpacity = useViewportStore((s) => s.xrayOpacity);
  const sixtySecondMode = useViewportStore((s) => s.sixtySecondMode);
  const measurementMode = useViewportStore((s) => s.measurementMode);
  const addMeasurementPoint = useViewportStore((s) => s.addMeasurementPoint);

  const hybridDialMode = useArchitectureStore((s) => s.hybridDialMode);
  const alphaDeg = useArchitectureStore((s) => s.openHeartAlphaDeg);
  const apertureShape = useArchitectureStore((s) => s.apertureShape);
  const exhibitionLevel = useArchitectureStore((s) => s.exhibitionLevel);
  const apertureMarginMm = useArchitectureStore((s) => s.apertureMarginMm);
  const ellipticalGearFinish = useArchitectureStore((s) => s.ellipticalGearFinish);
  const bridgeFinish = useArchitectureStore((s) => s.bridgeFinish);
  const showProtectiveCover = useArchitectureStore((s) => s.showProtectiveCover);
  const mechanicalHeartMode = useArchitectureStore((s) => s.mechanicalHeartMode);
  const showEnvelopeOverlay = useArchitectureStore((s) => s.showEnvelopeOverlay);
  const followPowerActive = useArchitectureStore((s) => s.followPowerActive);
  const handHighlightFocus = useArchitectureStore((s) => s.handHighlightFocus);

  const finishVariant = useSettingsStore((s) => s.finishVariant);
  const gearMaterialVariant = useSettingsStore((s) => s.gearMaterial);

  const viewMode = overrideViewMode ?? storeViewMode;
  const explodeAmount = overrideExplode ?? storeExplode;

  const finishColors = getFinishColors(finishVariant);
  const brushedTex = useMemo(() => getBrushedMetalTexture(), []);
  const peiTex = useMemo(() => getPeiGrainTexture(), []);

  const coords = useMemo(() => computeHybridMotorCoords(alphaDeg), [alphaDeg]);

  const envelope = useMemo(
    () =>
      computeOpenHeartEnvelope({
        alphaDeg,
        shape: apertureShape,
        exhibitionLevel,
        marginMm: apertureMarginMm,
        eccentricity,
      }),
    [alphaDeg, apertureShape, exhibitionLevel, apertureMarginMm, eccentricity]
  );

  const hourHandRef = useRef<THREE.Group>(null);
  const minuteHandRef = useRef<THREE.Group>(null);
  const secondHandRef = useRef<THREE.Group>(null);
  const ghostSecondRef = useRef<THREE.Group>(null);

  const ellSecInRef = useRef<THREE.Mesh>(null);
  const ellSecOutRef = useRef<THREE.Mesh>(null);
  const pitchOverlayInRef = useRef<THREE.Group>(null);
  const pitchOverlayOutRef = useRef<THREE.Group>(null);
  const contactMarkerRef = useRef<THREE.Mesh>(null);
  const minPinionRef = useRef<THREE.Mesh>(null);
  const minWheelRef = useRef<THREE.Mesh>(null);
  const hrPinionRef = useRef<THREE.Mesh>(null);
  const hrWheelRef = useRef<THREE.Mesh>(null);
  const secRodRef = useRef<THREE.Mesh>(null);
  const minTubeRef = useRef<THREE.Mesh>(null);
  const hrTubeRef = useRef<THREE.Mesh>(null);
  const secMotorShaftRef = useRef<THREE.Mesh>(null);
  const powerPulseRef = useRef<THREE.Mesh>(null);
  const uiSyncTimer = useRef(0);

  const geometries = useMemo(() => {
    const outerCase = createOuterCaseGeometry(-19, 63);
    const bezel = createFrontBezelGeometry(36);
    const crown = createFlutedCrownGeometry(16);
    const rearCover = createRearCoverGeometry(-22);
    const frontCover = new THREE.CylinderGeometry(121, 121, CASE_SPECS.transparentCoverThicknessMm, 72);
    frontCover.rotateX(Math.PI / 2);
    frontCover.translate(0, 0, 45);

    const lugNE = createSingleLugGeometry(1, 1, -4, 38);
    const lugNW = createSingleLugGeometry(-1, 1, -4, 38);
    const lugSW = createSingleLugGeometry(-1, -1, -4, 38);
    const lugSE = createSingleLugGeometry(1, -1, -4, 38);

    const dialClosed = createDialPlateGeometry(29);
    const dialSkeleton = createSkeletonDialPlateGeometry(29);

    const hourHand = createLanceHandGeometry('hour');
    const minuteHand = createLanceHandGeometry('minute');
    const secondHand = createSecondsHandGeometry();
    const hourCW = createCounterweightGeometry('hour');
    const minuteCW = createCounterweightGeometry('minute');
    const secondCW = createCounterweightGeometry('second');

    const backplate = createHybridBackplateGeometry();

    const r16 = createRoundGearGeometry({ teeth: 16, moduleMm: 1.0, faceWidthMm: 4, boreDiameterMm: 4 });
    const r48 = createRoundGearGeometry({ teeth: 48, moduleMm: 1.0, faceWidthMm: 4, boreDiameterMm: 6 });
    const r64 = createRoundGearGeometry({ teeth: 64, moduleMm: 1.0, faceWidthMm: 4, boreDiameterMm: 10 });

    const secondRod = createSolidShaftGeometry(3, 36, 5);
    const minuteTube = createHollowShaftGeometry(4, 6, 33, 5);
    const hourTube = createHollowShaftGeometry(8, 10, 29, 6);

    const b623 = createBearingGeometry(3, 10, 4);
    const b686 = createBearingGeometry(6, 13, 5);
    const b6800 = createBearingGeometry(10, 19, 5);
    const b625 = createBearingGeometry(
      BEARING_CATALOG['625ZZ'].boreMm,
      BEARING_CATALOG['625ZZ'].odMm,
      BEARING_CATALOG['625ZZ'].widthMm
    );
    const bush34 = createHollowCylinderGeometry(3, 4, 4, 0);
    const bush68 = createHollowCylinderGeometry(6, 8, 5, 0);

    return {
      outerCase, bezel, crown, rearCover, frontCover,
      lugNE, lugNW, lugSW, lugSE,
      dialClosed, dialSkeleton,
      hourHand, minuteHand, secondHand, hourCW, minuteCW, secondCW,
      backplate, r16, r48, r64,
      secondRod, minuteTube, hourTube,
      b623, b686, b6800, b625, bush34, bush68,
    };
  }, []);

  useEffect(() => {
    return () => {
      Object.values(geometries).forEach((g) => g.dispose());
    };
  }, [geometries]);

  const placementGeoms = useMemo(() => {
    const dialOpenHeart = createOpenHeartDialPlateGeometry(envelope.aperturePolygon, 29);
    const apertureTrim = createOpenHeartApertureTrimGeometry(envelope.aperturePolygon, 29, 1.5);
    const frontBridge = createFrontMovementBridgeGeometry(
      BASELINE_ELLIPSE_GEAR_SPECS.refCentreDistanceMm,
      alphaDeg,
      4.0
    );
    const chamberWall = createChamberPartitionGeometry(coords.S_SEC.xMm, coords.S_SEC.yMm, 4.0);
    return { dialOpenHeart, apertureTrim, frontBridge, chamberWall };
  }, [envelope, alphaDeg, coords.S_SEC.xMm, coords.S_SEC.yMm]);

  useEffect(() => {
    return () => {
      Object.values(placementGeoms).forEach((g) => g.dispose());
    };
  }, [placementGeoms]);

  const dilatedGeoms = useMemo(() => {
    return {
      dialTrack: createDialTrackGeometry(eccentricity, 32.0),
      dialNumerals: createWarpedDialNumeralsGeometry(eccentricity, 32.0),
      ellIn: createEllipticalGearGeometry({
        eccentricity,
        toothCount: 40,
        moduleMm: 1.5,
        faceWidthMm: 6,
        boreDiameterMm: 5,
        phaseOffsetPitches: 0,
        spokeStyle: 'horological',
      }),
      ellOut: createEllipticalGearGeometry({
        eccentricity,
        toothCount: 40,
        moduleMm: 1.5,
        faceWidthMm: 6,
        boreDiameterMm: 3,
        phaseOffsetPitches: 0.5,
        spokeStyle: 'horological',
      }),
    };
  }, [eccentricity]);

  useEffect(() => {
    return () => {
      Object.values(dilatedGeoms).forEach((g) => g.dispose());
    };
  }, [dilatedGeoms]);

  // Precompute pitch ellipse loop points for Mechanical Heart overlay
  const pitchLoopPoints = useMemo(() => {
    const a = BASELINE_ELLIPSE_GEAR_SPECS.refMajorSemiAxisMm;
    const { table } = buildPitchEllipseArcTable(a, eccentricity, 120);
    return table.map((p) => [p.x, p.y, 0] as [number, number, number]);
  }, [eccentricity]);

  useFrame((_, delta) => {
    const simSec = stepCanonicalClock(delta);
    const tx = computeHybridTransmission(simSec, canonicalClock.eccentricity, alphaDeg);

    if (hourHandRef.current) hourHandRef.current.rotation.z = tx.coaxialOutputAnglesRad.hourTube;
    if (minuteHandRef.current) minuteHandRef.current.rotation.z = tx.coaxialOutputAnglesRad.minuteTube;
    if (secondHandRef.current) secondHandRef.current.rotation.z = tx.coaxialOutputAnglesRad.secondRod;

    if (secRodRef.current) secRodRef.current.rotation.z = tx.coaxialOutputAnglesRad.secondRod;
    if (minTubeRef.current) minTubeRef.current.rotation.z = tx.coaxialOutputAnglesRad.minuteTube;
    if (hrTubeRef.current) hrTubeRef.current.rotation.z = tx.coaxialOutputAnglesRad.hourTube;

    if (ghostSecondRef.current) ghostSecondRef.current.rotation.z = -tx.clock.second.normalAngleRad;

    if (ellSecInRef.current) ellSecInRef.current.rotation.z = tx.ellipticalSecondPair.inputGearRotationZ;
    if (ellSecOutRef.current) ellSecOutRef.current.rotation.z = tx.ellipticalSecondPair.outputGearRotationZ;
    if (pitchOverlayInRef.current) pitchOverlayInRef.current.rotation.z = tx.ellipticalSecondPair.inputGearRotationZ;
    if (pitchOverlayOutRef.current) pitchOverlayOutRef.current.rotation.z = tx.ellipticalSecondPair.outputGearRotationZ;

    if (contactMarkerRef.current) {
      contactMarkerRef.current.position.set(
        tx.shaftSCoordsMm.xMm + tx.ellipticalSecondPair.contactFromInputMm.x,
        tx.shaftSCoordsMm.yMm + tx.ellipticalSecondPair.contactFromInputMm.y,
        24.0
      );
    }

    if (secMotorShaftRef.current) secMotorShaftRef.current.rotation.z = tx.motors.secondsShaftAngleRad;
    if (minPinionRef.current) minPinionRef.current.rotation.z = tx.gears.minutePinion16Z;
    if (minWheelRef.current) minWheelRef.current.rotation.z = tx.gears.minuteWheel48Z;
    if (hrPinionRef.current) hrPinionRef.current.rotation.z = tx.gears.hourPinion16Z;
    if (hrWheelRef.current) hrWheelRef.current.rotation.z = tx.gears.hourWheel64Z;

    if (powerPulseRef.current && (viewMode === 'powerflow' || followPowerActive)) {
      const phase = (simSec * 0.55) % 1;
      const pts = [
        new THREE.Vector3(coords.S_SEC.xMm, coords.S_SEC.yMm, -9),
        new THREE.Vector3(coords.S_SEC.xMm, coords.S_SEC.yMm, 20),
        new THREE.Vector3(0, 0, 20),
        new THREE.Vector3(0, 0, 40),
      ];
      const seg = Math.min(pts.length - 2, Math.floor(phase * (pts.length - 1)));
      const localT = phase * (pts.length - 1) - seg;
      powerPulseRef.current.position.lerpVectors(pts[seg], pts[seg + 1], localT);
    }

    uiSyncTimer.current += delta;
    if (uiSyncTimer.current >= 0.1) {
      uiSyncTimer.current = 0;
      syncUiClockFromCanonical();
    }
  });

  const getExplode = (id: string): [number, number, number] => {
    const m = COMP_BY_ID[id];
    if (!m || explodeAmount <= 0) return [0, 0, 0];
    return [
      (m.explodeRadialMm?.[0] ?? 0) * explodeAmount,
      (m.explodeRadialMm?.[1] ?? 0) * explodeAmount,
      m.explodeOffsetZMm * explodeAmount,
    ];
  };

  const getVisual = (id: string) => {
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

    // Mechanical Heart focus dimming
    if (interactive && mechanicalHeartMode) {
      const isHeart =
        id === 'elliptical-second-in' ||
        id === 'elliptical-second-out' ||
        id === 'movement-bridge' ||
        id === 'aperture-trim' ||
        id === 'second-rod' ||
        id === 'second-hand' ||
        id === 'bearings-set';
      if (!isHeart) {
        return { ...base, opacity: Math.min(base.opacity, 0.25), transparent: true };
      }
    }

    // Mechanical vs Electronic hand selector highlighting
    if (interactive && handHighlightFocus !== 'none') {
      const isSecSet = ['second-hand', 'second-rod', 'elliptical-second-in', 'elliptical-second-out', 'hyb-sec-motor'].includes(id);
      const isMinSet = ['minute-hand', 'minute-tube', 'hyb-min-driver', 'hyb-min-driven', 'hyb-min-motor'].includes(id);
      const isHrSet = ['hour-hand', 'hour-tube', 'hyb-hr-driver', 'hyb-hr-driven', 'hyb-hr-motor'].includes(id);
      const matches =
        (handHighlightFocus === 'second' && isSecSet) ||
        (handHighlightFocus === 'minute' && isMinSet) ||
        (handHighlightFocus === 'hour' && isHrSet);
      if (matches) {
        return { ...base, opacity: 1, transparent: false, emissive: '#FF6B25', emissiveIntensity: 0.42 };
      }
      return { ...base, opacity: Math.min(base.opacity, 0.16), transparent: true };
    }

    // Follow-the-Power highlight
    if (interactive && followPowerActive) {
      const isSecPower = ['hyb-sec-motor', 'elliptical-second-in', 'elliptical-second-out', 'second-rod', 'second-hand'].includes(id);
      if (isSecPower) {
        return { ...base, emissive: '#FF6B25', emissiveIntensity: 0.4 };
      }
      return { ...base, opacity: Math.min(base.opacity, 0.2), transparent: true };
    }

    if (interactive && highlightedStackupId) {
      const layer = HYBRID_ARCHITECTURE.stackup.find((l) => l.id === highlightedStackupId);
      const meta = COMP_BY_ID[id];
      if (layer && meta && meta.nominalZRangeMm[1] >= layer.startZMm && meta.nominalZRangeMm[0] <= layer.endZMm) {
        return { ...base, emissive: '#FF6B25', emissiveIntensity: 0.45 };
      }
    }
    return base;
  };

  const handleClick = (id: string) => (e: ThreeEvent<MouseEvent>) => {
    if (!interactive) return;
    e.stopPropagation();
    if (measurementMode) {
      addMeasurementPoint({ label: COMP_BY_ID[id]?.name ?? id, positionMm: [e.point.x, e.point.y, e.point.z] });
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
  const ellProps = getEllipticalFinishProps(ellipticalGearFinish);
  const brgProps = getBridgeFinishProps(bridgeFinish);
  const rndMat = getGearMaterialProps(gearMaterialVariant, false);

  const makeMat = (
    id: string,
    color: string,
    roughness: number,
    metalness: number,
    opts?: { bumpMap?: THREE.Texture | null; extraOpacity?: number; forceWire?: boolean }
  ) => {
    const v = getVisual(id);
    const op = v.opacity * (opts?.extraOpacity ?? 1);
    const trans = v.transparent || op < 0.99;
    return {
      color: isClay ? '#9BA0A8' : isBlueprint ? '#63B3D5' : color,
      roughness: isClay ? 0.85 : roughness,
      metalness: isClay ? 0.05 : metalness,
      transparent: trans,
      opacity: op,
      depthWrite: !trans || op > 0.85,
      wireframe: v.wireframe || Boolean(opts?.forceWire),
      emissive: v.emissive,
      emissiveIntensity: v.emissiveIntensity,
      bumpMap: isClay || isBlueprint ? null : (opts?.bumpMap ?? null),
      bumpScale: 0.22,
      clippingPlanes,
      clipShadows: true,
      side: clippingPlanes.length > 0 ? THREE.DoubleSide : THREE.FrontSide,
    };
  };

  const dialOpacityMul = hybridDialMode === 'transparent' ? 0.22 : 1.0;
  const activeDialGeom =
    hybridDialMode === 'closed'
      ? geometries.dialClosed
      : hybridDialMode === 'skeleton'
        ? geometries.dialSkeleton
        : placementGeoms.dialOpenHeart;

  const isOpenHeartCut = hybridDialMode === 'open-heart';

  return (
    <group
      ref={(n) => {
        if (exportGroupRef) exportGroupRef.current = n;
      }}
      position={[0, 0, zShiftMm]}
      name="TD02_HYBRID_OPEN_HEART_ASSEMBLY"
    >
      {/* 1. PROTECTIVE TRANSPARENT COVER */}
      {showProtectiveCover && getVisual('front-cover').visible && (
        <mesh geometry={geometries.frontCover} position={getExplode('front-cover')} onClick={handleClick('front-cover')} onDoubleClick={handleDoubleClick('front-cover')} onPointerOver={handleOver('front-cover')} onPointerOut={handleOut}>
          <meshPhysicalMaterial color="#E6EEF5" transparent opacity={getVisual('front-cover').opacity * 0.11} roughness={0.05} depthWrite={false} clippingPlanes={clippingPlanes} />
        </mesh>
      )}

      {/* 2. CLASSICAL BEZEL, CASE, LUGS, CROWN */}
      {getVisual('front-bezel').visible && (
        <mesh geometry={geometries.bezel} position={getExplode('front-bezel')} castShadow onClick={handleClick('front-bezel')} onDoubleClick={handleDoubleClick('front-bezel')} onPointerOver={handleOver('front-bezel')} onPointerOut={handleOut}>
          <meshStandardMaterial {...makeMat('front-bezel', finishColors.bezelColor, 0.26, 0.88, { bumpMap: brushedTex })} />
        </mesh>
      )}
      {getVisual('outer-case').visible && (
        <mesh geometry={geometries.outerCase} position={getExplode('outer-case')} castShadow onClick={handleClick('outer-case')} onDoubleClick={handleDoubleClick('outer-case')} onPointerOver={handleOver('outer-case')} onPointerOut={handleOut}>
          <meshStandardMaterial {...makeMat('outer-case', finishColors.caseColor, 0.32, 0.85, { bumpMap: brushedTex })} />
        </mesh>
      )}
      {getVisual('case-lugs').visible && (
        <group position={getExplode('case-lugs')} onClick={handleClick('case-lugs')} onPointerOver={handleOver('case-lugs')} onPointerOut={handleOut}>
          {[geometries.lugNE, geometries.lugNW, geometries.lugSW, geometries.lugSE].map((g, i) => (
            <mesh key={i} geometry={g}><meshStandardMaterial {...makeMat('case-lugs', finishColors.caseColor, 0.30, 0.86, { bumpMap: brushedTex })} /></mesh>
          ))}
        </group>
      )}
      {getVisual('decorative-crown').visible && (
        <mesh geometry={geometries.crown} position={getExplode('decorative-crown')} onClick={handleClick('decorative-crown')} onPointerOver={handleOver('decorative-crown')} onPointerOut={handleOut}>
          <meshStandardMaterial {...makeMat('decorative-crown', finishVariant === 'gold' ? '#D6BC83' : '#AEB5BE', 0.22, 0.92)} />
        </mesh>
      )}

      {/* 3. WARPED DIAL & OPEN-HEART BEVELED APERTURE TRIM */}
      {getVisual('dial-plate').visible && (
        <mesh
          geometry={activeDialGeom}
          position={getExplode('dial-plate')}
          receiveShadow
          onClick={handleClick('dial-plate')}
          onDoubleClick={handleDoubleClick('dial-plate')}
          onPointerOver={handleOver('dial-plate')}
          onPointerOut={handleOut}
        >
          <meshStandardMaterial {...makeMat('dial-plate', finishColors.dialColor, 0.82, 0.08, { bumpMap: peiTex, extraOpacity: dialOpacityMul })} />
        </mesh>
      )}
      {isOpenHeartCut && getVisual('aperture-trim').visible && (
        <mesh
          geometry={placementGeoms.apertureTrim}
          position={getExplode('aperture-trim')}
          onClick={handleClick('aperture-trim')}
          onPointerOver={handleOver('aperture-trim')}
          onPointerOut={handleOut}
        >
          <meshStandardMaterial {...makeMat('aperture-trim', finishVariant === 'gold' ? '#D6BC83' : '#CFD5DC', 0.2, 0.92)} />
        </mesh>
      )}
      {getVisual('dial-track').visible && (
        <mesh geometry={dilatedGeoms.dialTrack} position={getExplode('dial-track')} onClick={handleClick('dial-track')} onPointerOver={handleOver('dial-track')} onPointerOut={handleOut}>
          <meshStandardMaterial {...makeMat('dial-track', finishColors.numeralColor, 0.35, 0.72, { extraOpacity: dialOpacityMul })} />
        </mesh>
      )}
      {getVisual('dial-numerals').visible && (
        <mesh geometry={dilatedGeoms.dialNumerals} position={getExplode('dial-numerals')} onClick={handleClick('dial-numerals')} onPointerOver={handleOver('dial-numerals')} onPointerOut={handleOut}>
          <meshStandardMaterial {...makeMat('dial-numerals', finishColors.numeralColor, 0.25, 0.82, { extraOpacity: dialOpacityMul })} />
        </mesh>
      )}

      {/* 4. THREE HANDS */}
      <group ref={hourHandRef} position={[getExplode('hour-hand')[0], getExplode('hour-hand')[1], 34 + getExplode('hour-hand')[2]]}>
        {getVisual('hour-hand').visible && (
          <mesh geometry={geometries.hourHand} onClick={handleClick('hour-hand')} onPointerOver={handleOver('hour-hand')} onPointerOut={handleOut}>
            <meshStandardMaterial {...makeMat('hour-hand', finishColors.handColor, 0.24, 0.9)} />
          </mesh>
        )}
        {getVisual('hour-counterweight').visible && (
          <mesh geometry={geometries.hourCW} onClick={handleClick('hour-counterweight')} onPointerOver={handleOver('hour-counterweight')} onPointerOut={handleOut}>
            <meshStandardMaterial {...makeMat('hour-counterweight', finishColors.counterweightColor, 0.26, 0.88)} />
          </mesh>
        )}
      </group>
      <group ref={minuteHandRef} position={[getExplode('minute-hand')[0], getExplode('minute-hand')[1], 37 + getExplode('minute-hand')[2]]}>
        {getVisual('minute-hand').visible && (
          <mesh geometry={geometries.minuteHand} onClick={handleClick('minute-hand')} onPointerOver={handleOver('minute-hand')} onPointerOut={handleOut}>
            <meshStandardMaterial {...makeMat('minute-hand', finishColors.handColor, 0.22, 0.92)} />
          </mesh>
        )}
        {getVisual('minute-counterweight').visible && (
          <mesh geometry={geometries.minuteCW} onClick={handleClick('minute-counterweight')} onPointerOver={handleOver('minute-counterweight')} onPointerOut={handleOut}>
            <meshStandardMaterial {...makeMat('minute-counterweight', finishColors.counterweightColor, 0.26, 0.88)} />
          </mesh>
        )}
      </group>
      <group ref={secondHandRef} position={[getExplode('second-hand')[0], getExplode('second-hand')[1], 40 + getExplode('second-hand')[2]]}>
        {getVisual('second-hand').visible && (
          <mesh geometry={geometries.secondHand} onClick={handleClick('second-hand')} onPointerOver={handleOver('second-hand')} onPointerOut={handleOut}>
            <meshStandardMaterial {...makeMat('second-hand', finishColors.secondHandColor, 0.3, 0.65)} />
          </mesh>
        )}
        {getVisual('second-counterweight').visible && (
          <mesh geometry={geometries.secondCW} onClick={handleClick('second-counterweight')} onPointerOver={handleOver('second-counterweight')} onPointerOut={handleOut}>
            <meshStandardMaterial {...makeMat('second-counterweight', finishColors.counterweightColor, 0.28, 0.85)} />
          </mesh>
        )}
      </group>

      {(viewMode === 'ghost' || sixtySecondMode) && (
        <group ref={ghostSecondRef} position={[0, 0, 42]}>
          <mesh geometry={geometries.secondHand}>
            <meshBasicMaterial color="#63B3D5" transparent opacity={0.42} depthWrite={false} />
          </mesh>
        </group>
      )}

      {/* 5. VISIBLE FRONT MOVEMENT BRIDGE (Z = 24..28) */}
      {getVisual('movement-bridge').visible && (
        <group
          position={[getExplode('movement-bridge')[0], getExplode('movement-bridge')[1], 24 + getExplode('movement-bridge')[2]]}
          onClick={handleClick('movement-bridge')}
          onDoubleClick={handleDoubleClick('movement-bridge')}
          onPointerOver={handleOver('movement-bridge')}
          onPointerOut={handleOut}
        >
          <mesh geometry={placementGeoms.frontBridge}>
            <meshStandardMaterial {...makeMat('movement-bridge', brgProps.color, brgProps.roughness, brgProps.metalness)} />
          </mesh>
          {/* Polished recessed screw heads & bridge bearing caps */}
          <mesh position={[0, 0, 4.1]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[4.2, 4.2, 0.8, 24]} />
            <meshStandardMaterial {...makeMat('movement-bridge', '#CFD5DC', 0.16, 0.94)} />
          </mesh>
          <mesh position={[coords.S_SEC.xMm, coords.S_SEC.yMm, 4.1]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[3.4, 3.4, 1.0, 24]} />
            <meshStandardMaterial {...makeMat('movement-bridge', '#CFD5DC', 0.16, 0.94)} />
          </mesh>
        </group>
      )}

      {/* 6. VISIBLE FRONT ELLIPTICAL SECONDS PAIR (Z = 17..23) */}
      {getVisual('elliptical-second-in').visible && (
        <mesh
          ref={ellSecInRef}
          geometry={dilatedGeoms.ellIn}
          position={[coords.S_SEC.xMm + getExplode('elliptical-second-in')[0], coords.S_SEC.yMm + getExplode('elliptical-second-in')[1], 17 + getExplode('elliptical-second-in')[2]]}
          castShadow
          onClick={handleClick('elliptical-second-in')}
          onDoubleClick={handleDoubleClick('elliptical-second-in')}
          onPointerOver={handleOver('elliptical-second-in')}
          onPointerOut={handleOut}
        >
          <meshStandardMaterial {...makeMat('elliptical-second-in', ellProps.color, ellProps.roughness, ellProps.metalness)} />
        </mesh>
      )}
      {getVisual('elliptical-second-out').visible && (
        <mesh
          ref={ellSecOutRef}
          geometry={dilatedGeoms.ellOut}
          position={[getExplode('elliptical-second-out')[0], getExplode('elliptical-second-out')[1], 17 + getExplode('elliptical-second-out')[2]]}
          castShadow
          onClick={handleClick('elliptical-second-out')}
          onDoubleClick={handleDoubleClick('elliptical-second-out')}
          onPointerOver={handleOver('elliptical-second-out')}
          onPointerOut={handleOut}
        >
          <meshStandardMaterial {...makeMat('elliptical-second-out', ellProps.color, ellProps.roughness, ellProps.metalness)} />
        </mesh>
      )}

      {/* MECHANICAL HEART OVERLAYS (Pitch Ellipses, Contact Point, Line of Centres) */}
      {interactive && mechanicalHeartMode && showEnvelopeOverlay && (
        <group>
          <group ref={pitchOverlayInRef} position={[coords.S_SEC.xMm, coords.S_SEC.yMm, 23.6]}>
            <Line points={pitchLoopPoints} color="#63B3D5" lineWidth={1.4} />
          </group>
          <group ref={pitchOverlayOutRef} position={[0, 0, 23.6]}>
            <Line points={pitchLoopPoints} color="#FF6B25" lineWidth={1.4} />
          </group>
          <Line
            points={[[0, 0, 23.8], [coords.S_SEC.xMm, coords.S_SEC.yMm, 23.8]]}
            color="#9BA4AE"
            lineWidth={1}
            dashed
            dashSize={3}
            gapSize={2}
          />
          <mesh ref={contactMarkerRef}>
            <sphereGeometry args={[2.1, 16, 16]} />
            <meshBasicMaterial color="#FF6B25" />
          </mesh>
        </group>
      )}

      {/* 7. DARK RECESSED EXHIBITION CHAMBER PARTITION (Z = 12..16) */}
      {getVisual('chamber-plate').visible && (
        <mesh
          geometry={placementGeoms.chamberWall}
          position={[getExplode('chamber-plate')[0], getExplode('chamber-plate')[1], 12 + getExplode('chamber-plate')[2]]}
          receiveShadow
          onClick={handleClick('chamber-plate')}
          onPointerOver={handleOver('chamber-plate')}
          onPointerOut={handleOut}
        >
          <meshStandardMaterial {...makeMat('chamber-plate', '#0D1014', 0.85, 0.12)} />
        </mesh>
      )}

      {/* 8. CONCEALED COAXIAL SHAFTS */}
      {getVisual('second-rod').visible && (
        <mesh ref={secRodRef} geometry={geometries.secondRod} position={getExplode('second-rod')} onClick={handleClick('second-rod')} onPointerOver={handleOver('second-rod')} onPointerOut={handleOut}>
          <meshStandardMaterial {...makeMat('second-rod', '#DCE2E8', 0.18, 0.94)} />
        </mesh>
      )}
      {getVisual('minute-tube').visible && (
        <mesh ref={minTubeRef} geometry={geometries.minuteTube} position={getExplode('minute-tube')} onClick={handleClick('minute-tube')} onPointerOver={handleOver('minute-tube')} onPointerOut={handleOut}>
          <meshStandardMaterial {...makeMat('minute-tube', '#63B3D5', 0.24, 0.86)} />
        </mesh>
      )}
      {getVisual('hour-tube').visible && (
        <mesh ref={hrTubeRef} geometry={geometries.hourTube} position={getExplode('hour-tube')} onClick={handleClick('hour-tube')} onPointerOver={handleOver('hour-tube')} onPointerOut={handleOut}>
          <meshStandardMaterial {...makeMat('hour-tube', '#B28A45', 0.26, 0.88)} />
        </mesh>
      )}

      {/* 9. CONCEALED ELECTRONIC H/M CIRCULAR GEAR STAGES (Z = 6..11) */}
      {getVisual('hyb-min-driver').visible && (
        <mesh ref={minPinionRef} geometry={geometries.r16} position={[coords.M_MIN.xMm + getExplode('hyb-min-driver')[0], coords.M_MIN.yMm + getExplode('hyb-min-driver')[1], 6 + getExplode('hyb-min-driver')[2]]} onClick={handleClick('hyb-min-driver')} onPointerOver={handleOver('hyb-min-driver')} onPointerOut={handleOut}>
          <meshStandardMaterial {...makeMat('hyb-min-driver', rndMat.color, rndMat.roughness, rndMat.metalness)} />
        </mesh>
      )}
      {getVisual('hyb-min-driven').visible && (
        <mesh ref={minWheelRef} geometry={geometries.r48} position={[getExplode('hyb-min-driven')[0], getExplode('hyb-min-driven')[1], 6 + getExplode('hyb-min-driven')[2]]} onClick={handleClick('hyb-min-driven')} onPointerOver={handleOver('hyb-min-driven')} onPointerOut={handleOut}>
          <meshStandardMaterial {...makeMat('hyb-min-driven', '#63B3D5', 0.38, 0.4)} />
        </mesh>
      )}
      {getVisual('hyb-hr-driver').visible && (
        <mesh ref={hrPinionRef} geometry={geometries.r16} position={[coords.M_HR.xMm + getExplode('hyb-hr-driver')[0], coords.M_HR.yMm + getExplode('hyb-hr-driver')[1], 7 + getExplode('hyb-hr-driver')[2]]} onClick={handleClick('hyb-hr-driver')} onPointerOver={handleOver('hyb-hr-driver')} onPointerOut={handleOut}>
          <meshStandardMaterial {...makeMat('hyb-hr-driver', rndMat.color, rndMat.roughness, rndMat.metalness)} />
        </mesh>
      )}
      {getVisual('hyb-hr-driven').visible && (
        <mesh ref={hrWheelRef} geometry={geometries.r64} position={[getExplode('hyb-hr-driven')[0], getExplode('hyb-hr-driven')[1], 7 + getExplode('hyb-hr-driven')[2]]} onClick={handleClick('hyb-hr-driven')} onPointerOver={handleOver('hyb-hr-driven')} onPointerOut={handleOut}>
          <meshStandardMaterial {...makeMat('hyb-hr-driven', '#D5A454', 0.36, 0.52)} />
        </mesh>
      )}

      {/* 10. BACKPLATE, 3 MOTORS, BEARINGS, PCB, REAR HOUSING */}
      {getVisual('hyb-backplate').visible && (
        <mesh geometry={geometries.backplate} position={getExplode('hyb-backplate')} onClick={handleClick('hyb-backplate')} onPointerOver={handleOver('hyb-backplate')} onPointerOut={handleOut}>
          <meshStandardMaterial {...makeMat('hyb-backplate', '#252B33', 0.48, 0.48)} />
        </mesh>
      )}
      {getVisual('hyb-sec-motor').visible && (
        <group position={[coords.S_SEC.xMm + getExplode('hyb-sec-motor')[0], coords.S_SEC.yMm + getExplode('hyb-sec-motor')[1], -9 + getExplode('hyb-sec-motor')[2]]} onClick={handleClick('hyb-sec-motor')} onPointerOver={handleOver('hyb-sec-motor')} onPointerOut={handleOut}>
          <mesh><boxGeometry args={[42, 42, 18]} /><meshStandardMaterial {...makeMat('hyb-sec-motor', '#1C2026', 0.5, 0.45)} /></mesh>
          <mesh ref={secMotorShaftRef} position={[0, 0, 17]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[2.5, 2.5, 28, 16]} /><meshStandardMaterial {...makeMat('hyb-sec-motor', '#DDE1E5', 0.2, 0.92)} />
          </mesh>
        </group>
      )}
      {getVisual('hyb-min-motor').visible && (
        <group position={[coords.M_MIN.xMm + getExplode('hyb-min-motor')[0], coords.M_MIN.yMm + getExplode('hyb-min-motor')[1], -8 + getExplode('hyb-min-motor')[2]]} rotation={[Math.PI / 2, 0, 0]} onClick={handleClick('hyb-min-motor')} onPointerOver={handleOver('hyb-min-motor')} onPointerOut={handleOut}>
          <mesh><cylinderGeometry args={[14, 14, 16, 28]} /><meshStandardMaterial {...makeMat('hyb-min-motor', '#2A333F', 0.4, 0.65)} /></mesh>
        </group>
      )}
      {getVisual('hyb-hr-motor').visible && (
        <group position={[coords.M_HR.xMm + getExplode('hyb-hr-motor')[0], coords.M_HR.yMm + getExplode('hyb-hr-motor')[1], -8 + getExplode('hyb-hr-motor')[2]]} rotation={[Math.PI / 2, 0, 0]} onClick={handleClick('hyb-hr-motor')} onPointerOver={handleOver('hyb-hr-motor')} onPointerOut={handleOut}>
          <mesh><cylinderGeometry args={[14, 14, 16, 28]} /><meshStandardMaterial {...makeMat('hyb-hr-motor', '#2A333F', 0.4, 0.65)} /></mesh>
        </group>
      )}
      {getVisual('bearings-set').visible && (
        <group position={getExplode('bearings-set')} onClick={handleClick('bearings-set')} onPointerOver={handleOver('bearings-set')} onPointerOut={handleOut}>
          <mesh geometry={geometries.b623} position={[0, 0, 24]}><meshStandardMaterial {...makeMat('bearings-set', '#DDE2E8', 0.16, 0.95)} /></mesh>
          <mesh geometry={geometries.b686} position={[0, 0, 12]}><meshStandardMaterial {...makeMat('bearings-set', '#DDE2E8', 0.16, 0.95)} /></mesh>
          <mesh geometry={geometries.b6800} position={[0, 0, 12]}><meshStandardMaterial {...makeMat('bearings-set', '#DDE2E8', 0.16, 0.95)} /></mesh>
          <mesh geometry={geometries.b625} position={[coords.S_SEC.xMm, coords.S_SEC.yMm, 24]}><meshStandardMaterial {...makeMat('bearings-set', '#DDE2E8', 0.16, 0.95)} /></mesh>
          <mesh geometry={geometries.bush34} position={[0, 0, 18]}><meshStandardMaterial {...makeMat('bearings-set', '#C69D52', 0.35, 0.7)} /></mesh>
          <mesh geometry={geometries.bush68} position={[0, 0, 18]}><meshStandardMaterial {...makeMat('bearings-set', '#C69D52', 0.35, 0.7)} /></mesh>
        </group>
      )}
      {getVisual('electronics-board').visible && (
        <mesh position={[-14 + getExplode('electronics-board')[0], -48 + getExplode('electronics-board')[1], -11 + getExplode('electronics-board')[2]]} onClick={handleClick('electronics-board')} onPointerOver={handleOver('electronics-board')} onPointerOut={handleOut}>
          <boxGeometry args={[84, 48, 4]} />
          <meshStandardMaterial {...makeMat('electronics-board', '#15251E', 0.5, 0.3)} />
        </mesh>
      )}
      {getVisual('hall-sensors').visible && (
        <group position={getExplode('hall-sensors')} onClick={handleClick('hall-sensors')} onPointerOver={handleOver('hall-sensors')} onPointerOut={handleOut}>
          <mesh position={[coords.S_SEC.xMm, coords.S_SEC.yMm, 13]}><boxGeometry args={[5, 5, 3]} /><meshStandardMaterial {...makeMat('hall-sensors', '#FF6B25', 0.35, 0.4)} /></mesh>
          <mesh position={[0, 25, 7]}><boxGeometry args={[5, 5, 3]} /><meshStandardMaterial {...makeMat('hall-sensors', '#63B3D5', 0.35, 0.4)} /></mesh>
          <mesh position={[-33, 0, 8]}><boxGeometry args={[5, 5, 3]} /><meshStandardMaterial {...makeMat('hall-sensors', '#D5A454', 0.35, 0.4)} /></mesh>
        </group>
      )}
      {getVisual('rear-cover').visible && (
        <mesh geometry={geometries.rearCover} position={getExplode('rear-cover')} onClick={handleClick('rear-cover')} onPointerOver={handleOver('rear-cover')} onPointerOut={handleOut}>
          <meshStandardMaterial {...makeMat('rear-cover', '#1C2026', 0.58, 0.35)} />
        </mesh>
      )}

      {explodeAmount > 0.02 && (
        <>
          <Line points={[[0, 0, -40], [0, 0, 98]]} color="#63B3D5" lineWidth={1} dashed dashSize={5} gapSize={3} transparent opacity={0.5} />
          <Line points={[[coords.S_SEC.xMm, coords.S_SEC.yMm, -40], [coords.S_SEC.xMm, coords.S_SEC.yMm, 65]]} color="#FF6B25" lineWidth={1} dashed dashSize={5} gapSize={3} transparent opacity={0.45} />
        </>
      )}

      {(viewMode === 'powerflow' || followPowerActive) && (
        <group>
          <Line
            points={[
              [coords.S_SEC.xMm, coords.S_SEC.yMm, -9],
              [coords.S_SEC.xMm, coords.S_SEC.yMm, 20],
              [0, 0, 20],
              [0, 0, 40],
            ]}
            color="#FF6B25"
            lineWidth={2.2}
          />
          <Line points={[[0, 32, -8], [0, 32, 8], [0, 0, 8], [0, 0, 37]]} color="#63B3D5" lineWidth={1.5} />
          <Line points={[[-40, 0, -8], [-40, 0, 9], [0, 0, 9], [0, 0, 34]]} color="#D5A454" lineWidth={1.5} />
          <mesh ref={powerPulseRef}><sphereGeometry args={[3.0, 16, 16]} /><meshBasicMaterial color="#FF6B25" /></mesh>
        </group>
      )}
    </group>
  );
};
