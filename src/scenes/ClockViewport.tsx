import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import {
  ContactShadows,
  Environment,
  Grid,
  Lightformer,
  Line,
  OrbitControls,
  OrthographicCamera,
  PerspectiveCamera,
} from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { UnifiedClockAssembly } from './UnifiedClockAssembly';
import { ArchitectureId } from '../architectures/architectureTypes';
import { RenderViewMode } from '../data/clockSpecifications';
import { useViewportStore, CameraPreset } from '../stores/viewportStore';
import { useAssemblyStore } from '../stores/assemblyStore';
import { useSettingsStore } from '../stores/settingsStore';
import { COMPONENT_BY_ID } from '../data/componentRegistry';
import { SHAFT_COORDINATES } from '../data/assemblyCoordinates';
import { formatClockTime } from '../simulation/clockMath';
import { useSimulationStore } from '../stores/simulationStore';

import { useArchitectureStore } from '../stores/architectureStore';
import { getArchitecture } from '../architectures/architectureRegistry';
import { computeEllipticalGearParams } from '../simulation/ellipseMath';

const PRESET_VIEWS: Record<
  CameraPreset,
  { pos: [number, number, number]; target: [number, number, number] }
> = {
  front: { pos: [0, 0, 580], target: [0, 0, 65] },
  rear: { pos: [0, 0, -450], target: [0, 0, 45] },
  side: { pos: [520, 0, 55], target: [0, 0, 55] },
  top: { pos: [0, 520, 55], target: [0, 0, 55] },
  iso: { pos: [320, 190, 440], target: [0, 0, 55] },
  openHeart: { pos: [65, -35, 240], target: [29, -12, 80] },
  reset: { pos: [105, -32, 565], target: [-28, -4, 65] },
};

const CameraRig: React.FC = () => {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const cameraPreset = useViewportStore((s) => s.cameraPreset);
  const cameraPresetNonce = useViewportStore((s) => s.cameraPresetNonce);
  const focusTargetId = useAssemblyStore((s) => s.cameraFocusTargetId);
  const requestFocusComponent = useAssemblyStore((s) => s.requestFocusComponent);
  const activeArch = useArchitectureStore((s) => s.activeArchitecture);
  const openHeartAlphaDeg = useArchitectureStore((s) => s.openHeartAlphaDeg);
  const mechanicalHeartMode = useArchitectureStore((s) => s.mechanicalHeartMode);
  const eccentricity = useSimulationStore((s) => s.eccentricity);
  const { camera } = useThree();

  const animGoal = useRef<{
    pos: THREE.Vector3;
    target: THREE.Vector3;
    active: boolean;
  }>({
    pos: new THREE.Vector3(105, -32, 565),
    target: new THREE.Vector3(-28, -4, 65),
    active: false,
  });

  useEffect(() => {
    if (cameraPreset === 'openHeart' || mechanicalHeartMode) {
      const cd = computeEllipticalGearParams({
        eccentricity,
        toothCount: 40,
        moduleMm: 1.5,
      }).centreDistanceMm;
      const alphaRad = (openHeartAlphaDeg * Math.PI) / 180;
      const mx = 0.5 * cd * Math.cos(alphaRad);
      const my = 0.5 * cd * Math.sin(alphaRad);
      const zGear = activeArch === 'B' ? 80 : 35;
      animGoal.current = {
        pos: new THREE.Vector3(mx + 38, my - 18, zGear + 178),
        target: new THREE.Vector3(mx + 10, my, zGear),
        active: true,
      };
      return;
    }
    const p = PRESET_VIEWS[cameraPreset] ?? PRESET_VIEWS.reset;
    animGoal.current = {
      pos: new THREE.Vector3(...p.pos),
      target: new THREE.Vector3(...p.target),
      active: true,
    };
  }, [cameraPreset, cameraPresetNonce, mechanicalHeartMode, openHeartAlphaDeg, eccentricity, activeArch]);

  useEffect(() => {
    if (!focusTargetId) return;
    const meta = COMPONENT_BY_ID[focusTargetId];
    if (!meta) return;
    const zMid = (meta.nominalZRangeMm[0] + meta.nominalZRangeMm[1]) * 0.5;
    const shaft = meta.shaftId ? SHAFT_COORDINATES[meta.shaftId] : { xMm: 0, yMm: 0 };
    const tgt = new THREE.Vector3(shaft.xMm, shaft.yMm, zMid);
    const pos = new THREE.Vector3(shaft.xMm + 110, shaft.yMm + 60, zMid + 210);
    animGoal.current = { pos, target: tgt, active: true };
    requestFocusComponent(null);
  }, [focusTargetId, requestFocusComponent]);

  useFrame((_, delta) => {
    if (!animGoal.current.active || !controlsRef.current) return;
    const t = Math.min(1, delta * 7);
    camera.position.lerp(animGoal.current.pos, t);
    controlsRef.current.target.lerp(animGoal.current.target, t);
    controlsRef.current.update();
    if (
      camera.position.distanceTo(animGoal.current.pos) < 0.8 &&
      controlsRef.current.target.distanceTo(animGoal.current.target) < 0.8
    ) {
      animGoal.current.active = false;
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.07}
      minDistance={90}
      maxDistance={1200}
      target={[-28, -4, 65]}
      onStart={() => {
        animGoal.current.active = false;
      }}
    />
  );
};

interface ClockViewportProps {
  onCanvasReady?: (canvas: HTMLCanvasElement) => void;
  exportGroupRef?: React.RefObject<THREE.Group | null>;
  architectureId?: ArchitectureId;
  overrideViewMode?: RenderViewMode;
  overrideExplode?: number;
  interactive?: boolean;
}

function detectWebGL(): boolean {
  if (typeof document === 'undefined') return true;
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl2') || canvas.getContext('webgl'))
    );
  } catch {
    return false;
  }
}

export const ClockViewport: React.FC<ClockViewportProps> = ({
  onCanvasReady,
  exportGroupRef,
  architectureId,
  overrideViewMode,
  overrideExplode,
  interactive = true,
}) => {
  const [webglOk] = useState<boolean>(() => detectWebGL());
  const storeViewMode = useViewportStore((s) => s.viewMode);
  const viewMode = overrideViewMode ?? storeViewMode;
  const projection = useViewportStore((s) => s.cameraProjection);
  const clippingEnabled = useViewportStore((s) => s.clippingEnabled);
  const clipXMm = useViewportStore((s) => s.clipXMm);
  const clipYMm = useViewportStore((s) => s.clipYMm);
  const clipZMm = useViewportStore((s) => s.clipZMm);
  const measurementPoints = useViewportStore((s) => s.measurementPoints);
  const selectComponent = useAssemblyStore((s) => s.selectComponent);

  const quality = useSettingsStore((s) => s.quality);
  const uiSimSec = useSimulationStore((s) => s.uiSimulationSeconds);
  const eccentricity = useSimulationStore((s) => s.eccentricity);
  const showLabels = useViewportStore((s) => s.showComponentLabels);
  const activeArch = useArchitectureStore((s) => s.activeArchitecture);
  const archDef = getArchitecture(architectureId ?? activeArch);

  const clippingPlanes = useMemo(() => {
    if (!clippingEnabled && viewMode !== 'crossSection') return [];
    return [
      new THREE.Plane(new THREE.Vector3(-1, 0, 0), clipXMm),
      new THREE.Plane(new THREE.Vector3(0, -1, 0), clipYMm),
      new THREE.Plane(new THREE.Vector3(0, 0, -1), clipZMm),
    ];
  }, [clippingEnabled, viewMode, clipXMm, clipYMm, clipZMm]);

  const dpr: [number, number] =
    quality === 'low'
      ? [0.75, 1]
      : quality === 'balanced'
        ? [1, 1.5]
        : [1, 2];

  if (!webglOk) {
    return (
      <div className="webgl-fallback">
        <div className="webgl-fallback-card">
          <div className="mono-label">WEBGL FALLBACK — 2D MATHEMATICAL INSTRUMENT</div>
          <h2>TIME / DILATION</h2>
          <p>
            WebGL hardware acceleration is unavailable in this environment. The canonical mathematical
            simulation remains active at {formatClockTime(uiSimSec, true)} (e = {eccentricity.toFixed(2)}).
          </p>
        </div>
      </div>
    );
  }

  const bgColor =
    viewMode === 'blueprint'
      ? '#09131F'
      : viewMode === 'manufacturing'
        ? '#12151A'
        : '#101318';

  return (
    <div style={{ width: '100%', height: '100%', position: 'relative' }}>
      <Canvas
        shadows={quality === 'high' || quality === 'cinematic'}
        dpr={dpr}
        gl={{
          antialias: quality !== 'low',
          preserveDrawingBuffer: true, // enables instant PNG viewport screenshot
          localClippingEnabled: true,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.08,
        }}
        onCreated={({ gl }) => {
          gl.localClippingEnabled = true;
          onCanvasReady?.(gl.domElement);
        }}
        onPointerMissed={() => selectComponent(null)}
      >
        <color attach="background" args={[bgColor]} />

        {projection === 'perspective' ? (
          <PerspectiveCamera makeDefault position={[105, -32, 565]} fov={36} near={2} far={4000} />
        ) : (
          <OrthographicCamera makeDefault position={[0, 0, 560]} zoom={2.1} near={-1000} far={3000} />
        )}

        <CameraRig />

        {/* Procedural Studio Lighting */}
        <ambientLight intensity={viewMode === 'manufacturing' || viewMode === 'blueprint' ? 0.9 : 0.35} />
        <directionalLight
          position={[220, 280, 360]}
          intensity={viewMode === 'manufacturing' ? 1.2 : 1.7}
          castShadow={quality === 'high' || quality === 'cinematic'}
          shadow-mapSize={[1024, 1024]}
          shadow-camera-near={50}
          shadow-camera-far={1200}
          shadow-camera-left={-220}
          shadow-camera-right={220}
          shadow-camera-top={220}
          shadow-camera-bottom={-220}
        />
        <directionalLight position={[-260, -140, 240]} intensity={0.65} color="#8BAEC4" />
        <directionalLight position={[-140, 160, -440]} intensity={1.35} color="#DDE6F0" />
        <pointLight position={[180, -160, -240]} intensity={0.9} color="#FF8A45" distance={900} />

        {/* Offline procedural studio reflections */}
        {viewMode !== 'blueprint' && viewMode !== 'clay' && (
          <Environment resolution={256}>
            <Lightformer
              form="rect"
              intensity={2.4}
              position={[0, 300, 300]}
              scale={[400, 120, 1]}
              target={[0, 0, 0]}
              color="#F4F6F9"
            />
            <Lightformer
              form="rect"
              intensity={1.5}
              position={[-300, 60, 150]}
              scale={[160, 320, 1]}
              target={[0, 0, 0]}
              color="#7198AE"
            />
            <Lightformer
              form="ring"
              intensity={1.2}
              position={[260, -180, 180]}
              scale={[140, 140, 1]}
              target={[0, 0, 0]}
              color="#FF9A5C"
            />
          </Environment>
        )}

        {/* Blueprint / Engineering Grid */}
        {(viewMode === 'blueprint' || viewMode === 'manufacturing') && (
          <Grid
            position={[0, 0, -45]}
            rotation={[Math.PI / 2, 0, 0]}
            args={[600, 600]}
            cellSize={10}
            cellThickness={0.5}
            cellColor={viewMode === 'blueprint' ? '#1E3A54' : '#24282E'}
            sectionSize={50}
            sectionThickness={1}
            sectionColor={viewMode === 'blueprint' ? '#39688D' : '#3A414A'}
            fadeDistance={900}
          />
        )}

        <UnifiedClockAssembly
          architectureId={architectureId}
          clippingPlanes={clippingPlanes}
          exportGroupRef={exportGroupRef}
          overrideViewMode={overrideViewMode}
          overrideExplode={overrideExplode}
          interactive={interactive}
        />

        {/* Visual cross-section plane frame */}
        {(clippingEnabled || viewMode === 'crossSection') && (
          <group position={[0, 0, clipZMm]}>
            <mesh>
              <ringGeometry args={[145, 147, 64]} />
              <meshBasicMaterial color="#FF7020" side={THREE.DoubleSide} transparent opacity={0.75} />
            </mesh>
          </group>
        )}

        {/* Measurement Line between 2 clicked points */}
        {measurementPoints.length === 2 && (
          <Line
            points={[measurementPoints[0].positionMm, measurementPoints[1].positionMm]}
            color="#FF7020"
            lineWidth={2.5}
          />
        )}

        {quality === 'cinematic' && viewMode === 'cinematic' && (
          <ContactShadows
            position={[0, -170, 35]}
            opacity={0.45}
            scale={520}
            blur={2.4}
            far={260}
          />
        )}
      </Canvas>

      {showLabels && interactive && (
        <div className="viewport-labels-hud">
          <div className="canvas-callout-tag accent">{archDef.code} · {archDef.shortLabel}</div>
          <div className="canvas-callout-tag">AXIS C · COAXIAL Ø3 / Ø6 / Ø10 MM</div>
          <div className="canvas-callout-tag">
            {archDef.id === 'A'
              ? '1 RPM MOTOR · 60:1 MIN · 12:1 HR · 6× ELLIPTICAL'
              : 'OPEN-HEART ELLIPTICAL SEC + ELEC 3:1 MIN & 4:1 HR'}
          </div>
        </div>
      )}
    </div>
  );
};
