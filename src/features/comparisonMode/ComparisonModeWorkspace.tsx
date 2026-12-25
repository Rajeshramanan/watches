import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { COMPARISON_MATRIX_ROWS, ARCHITECTURE_LIST } from '../../architectures/architectureRegistry';
import { RenderViewMode } from '../../data/clockSpecifications';
import { ComparisonPreset, useViewportStore } from '../../stores/viewportStore';
import { useSettingsStore } from '../../stores/settingsStore';
import { useSimulationStore } from '../../stores/simulationStore';
import { formatClockTime } from '../../simulation/clockMath';
import { UnifiedClockAssembly } from '../../scenes/UnifiedClockAssembly';

const PRESET_CAMERAS: Record<ComparisonPreset, { pos: [number, number, number]; target: [number, number, number]; viewMode: RenderViewMode; explode: number }> = {
  front: { pos: [0, 0, 980], target: [0, 0, 50], viewMode: 'cinematic', explode: 0 },
  rear: { pos: [0, 0, -860], target: [0, 0, 40], viewMode: 'cinematic', explode: 0 },
  side: { pos: [740, 120, 460], target: [0, 0, 45], viewMode: 'xray', explode: 0 },
  exploded: { pos: [380, 210, 860], target: [0, 0, 55], viewMode: 'cinematic', explode: 0.75 },
  powerflow: { pos: [160, -80, 900], target: [0, 0, 45], viewMode: 'powerflow', explode: 0 },
  transparent: { pos: [180, 90, 920], target: [0, 0, 45], viewMode: 'xray', explode: 0 },
};

const ComparisonCameraRig: React.FC<{ preset: ComparisonPreset; syncOrbit: boolean }> = ({
  preset,
}) => {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const { camera } = useThree();
  const goal = useRef({
    pos: new THREE.Vector3(...PRESET_CAMERAS[preset].pos),
    target: new THREE.Vector3(...PRESET_CAMERAS[preset].target),
    active: true,
  });

  useEffect(() => {
    const p = PRESET_CAMERAS[preset];
    goal.current = {
      pos: new THREE.Vector3(...p.pos),
      target: new THREE.Vector3(...p.target),
      active: true,
    };
  }, [preset]);

  useFrame((_, delta) => {
    if (!goal.current.active || !controlsRef.current) return;
    const t = Math.min(1, delta * 6);
    camera.position.lerp(goal.current.pos, t);
    controlsRef.current.target.lerp(goal.current.target, t);
    controlsRef.current.update();
    if (camera.position.distanceTo(goal.current.pos) < 1) {
      goal.current.active = false;
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.07}
      minDistance={220}
      maxDistance={1800}
      onStart={() => {
        goal.current.active = false;
      }}
    />
  );
};

export const ComparisonModeWorkspace: React.FC = () => {
  const [showMatrix, setShowMatrix] = useState(true);
  const preset = useViewportStore((s) => s.comparisonPreset);
  const setPreset = useViewportStore((s) => s.setComparisonPreset);
  const syncOrbit = useViewportStore((s) => s.comparisonSyncOrbit);
  const setSyncOrbit = useViewportStore((s) => s.setComparisonSyncOrbit);
  const setComparisonMode = useViewportStore((s) => s.setComparisonMode);

  const finishVariant = useSettingsStore((s) => s.finishVariant);
  const toggleFinishVariant = useSettingsStore((s) => s.toggleFinishVariant);
  const uiSimSec = useSimulationStore((s) => s.uiSimulationSeconds);
  const eccentricity = useSimulationStore((s) => s.eccentricity);

  const cfg = PRESET_CAMERAS[preset];

  return (
    <div className="comparison-shell">
      <div className="comparison-topbar">
        <div className="topbar-left">
          <span className="mono-badge">COMPARE A / B</span>
          <span className="topbar-name">TD-01 MECHANICAL VS TD-02 HYBRID OPEN-HEART</span>
          <span className="mono-time">{formatClockTime(uiSimSec, true)}</span>
          <span className="mono-dim">e = {eccentricity.toFixed(2)}</span>
        </div>

        <div className="topbar-center">
          {(
            [
              ['front', 'Front'],
              ['rear', 'Rear'],
              ['side', 'Side Profile'],
              ['exploded', 'Exploded'],
              ['powerflow', 'Power Flow'],
              ['transparent', 'Transparent'],
            ] as const
          ).map(([id, lbl]) => (
            <button
              key={id}
              type="button"
              className={`mini-btn ${preset === id ? 'active' : ''}`}
              onClick={() => setPreset(id)}
            >
              {lbl}
            </button>
          ))}
        </div>

        <div className="topbar-right">
          <button
            type="button"
            className={`mini-btn ${syncOrbit ? 'active' : ''}`}
            onClick={() => setSyncOrbit(!syncOrbit)}
          >
            {syncOrbit ? 'Orbit: Synced' : 'Orbit: Free'}
          </button>
          <button type="button" className="mini-btn" onClick={toggleFinishVariant}>
            Finish: {finishVariant === 'stealth' ? 'Stealth' : 'Gold'}
          </button>
          <button
            type="button"
            className={`mini-btn ${showMatrix ? 'active' : ''}`}
            onClick={() => setShowMatrix((v) => !v)}
          >
            Spec Matrix
          </button>
          <button
            type="button"
            className="mini-btn accent"
            onClick={() => setComparisonMode(false)}
          >
            Exit Compare
          </button>
        </div>
      </div>

      <div className="compare-labels-bar">
        {ARCHITECTURE_LIST.map((arch) => (
          <div key={arch.id} className="compare-label-col">
            <span className="mono-accent">{arch.code}</span>
            <span>{arch.shortLabel}</span>
            <span className="mono-dim">~{arch.nominalDepthMm} mm · {arch.ellipticalGearCount} ell. · {arch.motorAxisCount} mot.</span>
          </div>
        ))}
      </div>

      <div className="comparison-viewport">
        <Canvas dpr={[1, 1.5]} camera={{ position: [0, 0, 980], fov: 35, near: 4, far: 5000 }}>
          <color attach="background" args={['#101318']} />
          <ambientLight intensity={0.5} />
          <directionalLight position={[260, 320, 480]} intensity={1.6} />
          <directionalLight position={[-220, 180, -460]} intensity={1.2} color="#DDE6F0" />
          <directionalLight position={[-320, -140, 260]} intensity={0.7} color="#63B3D5" />
          <Environment resolution={128}>
            <Lightformer form="rect" intensity={2.2} position={[0, 320, 320]} scale={[700, 120, 1]} target={[0, 0, 0]} color="#F2F4F6" />
          </Environment>

          <ComparisonCameraRig preset={preset} syncOrbit={syncOrbit} />

          {ARCHITECTURE_LIST.map((arch, idx) => {
            const xOffset = (idx - 0.5) * 360;
            return (
              <group key={arch.id} position={[xOffset, 0, 0]}>
                <UnifiedClockAssembly
                  architectureId={arch.id}
                  overrideViewMode={cfg.viewMode}
                  overrideExplode={cfg.explode}
                  interactive={false}
                />
              </group>
            );
          })}
        </Canvas>
      </div>

      {showMatrix && (
        <div className="comparison-matrix-drawer">
          <div className="mono-label" style={{ marginBottom: 6 }}>
            SPECIFICATION COMPARISON MATRIX (DESIGN ESTIMATES VS VALIDATED PHYSICAL MEASUREMENTS)
          </div>
          <table className="eng-table compact">
            <thead>
              <tr>
                <th>Attribute</th>
                <th>TD-01 Full Mechanical (A)</th>
                <th>TD-02 Hybrid Open-Heart (B)</th>
              </tr>
            </thead>
            <tbody>
              {COMPARISON_MATRIX_ROWS.map((r) => (
                <tr key={r.feature}>
                  <td>{r.feature}</td>
                  <td className="mono">{r.a}</td>
                  <td className="mono">{r.b}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
