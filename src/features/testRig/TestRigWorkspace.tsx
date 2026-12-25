import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Line } from '@react-three/drei';
import { Download, Play, Pause, AlertTriangle, RotateCcw } from 'lucide-react';
import { TEST_RIG_SPECS } from '../../data/clockSpecifications';
import { computeEllipticalPairKinematics } from '../../simulation/gearKinematics';
import { createEllipticalGearGeometry } from '../../geometry/ellipticalGear';
import { createBearingGeometry } from '../../geometry/bearingGeometry';
import { createSolidShaftGeometry } from '../../geometry/shaftGeometry';
import {
  createCalibrationCouponGeometry,
  createTestRigBaseplateGeometry,
} from '../../geometry/testRigGeometry';
import { exportValidatedRigStl } from '../../utilities/exports';

const TestRigScene3D: React.FC<{
  mode: 'assembled' | 'exploded' | 'drawing';
  phiRad: number;
  running: boolean;
  onPhiUpdate: (phi: number) => void;
}> = ({ mode, phiRad, running, onPhiUpdate }) => {
  const inGearRef = useRef<THREE.Mesh>(null);
  const outGearRef = useRef<THREE.Mesh>(null);
  const localPhi = useRef(phiRad);

  useEffect(() => {
    localPhi.current = phiRad;
  }, [phiRad]);

  const geoms = useMemo(() => {
    return {
      baseplate: createTestRigBaseplateGeometry(),
      coupon: createCalibrationCouponGeometry(),
      bearing625: createBearingGeometry(5, 16, 5),
      shaft: createSolidShaftGeometry(5, 30, 0),
      ellIn: createEllipticalGearGeometry({
        eccentricity: 0.4,
        toothCount: 40,
        moduleMm: 1.5,
        faceWidthMm: 6,
        boreDiameterMm: 5,
        phaseOffsetPitches: 0,
      }),
      ellOut: createEllipticalGearGeometry({
        eccentricity: 0.4,
        toothCount: 40,
        moduleMm: 1.5,
        faceWidthMm: 6,
        boreDiameterMm: 5,
        phaseOffsetPitches: 0.5,
      }),
    };
  }, []);

  useEffect(() => {
    return () => {
      Object.values(geoms).forEach((g) => g.dispose());
    };
  }, [geoms]);

  const hw = TEST_RIG_SPECS.baseplateWidthMm * 0.5;
  const hh = TEST_RIG_SPECS.baseplateHeightMm * 0.5;
  const inX = TEST_RIG_SPECS.inputCenterMm.x - hw;
  const inY = TEST_RIG_SPECS.inputCenterMm.y - hh;
  const outX = TEST_RIG_SPECS.outputCenterMm.x - hw;
  const outY = TEST_RIG_SPECS.outputCenterMm.y - hh;

  useFrame((_, delta) => {
    if (running) {
      localPhi.current += (delta * Math.PI * 2) / 60; // 1 RPM exact
      onPhiUpdate(localPhi.current);
    }
    const kin = computeEllipticalPairKinematics({
      phiRad: localPhi.current,
      eccentricity: 0.4,
    });
    if (inGearRef.current) inGearRef.current.rotation.z = kin.inputGearRotationZ;
    if (outGearRef.current) outGearRef.current.rotation.z = kin.outputGearRotationZ;
  });

  const ex = mode === 'exploded' ? 1 : 0;
  const wire = mode === 'drawing';

  return (
    <>
      <color attach="background" args={[wire ? '#09131F' : '#0B0D10']} />
      <ambientLight intensity={0.7} />
      <directionalLight position={[90, 110, 140]} intensity={1.5} />
      <directionalLight position={[-80, -60, 80]} intensity={0.6} color="#7198AE" />
      <OrbitControls enableDamping target={[0, 0, 12]} />

      {/* Baseplate Z=0..12 */}
      <mesh geometry={geoms.baseplate}>
        <meshStandardMaterial color={wire ? '#7198AE' : '#252A32'} roughness={0.55} metalness={0.25} wireframe={wire} />
      </mesh>

      {/* 4x 625ZZ bearings (top Z=7..12 and bottom Z=0..5) */}
      {[inX, outX].map((sx, idx) => (
        <React.Fragment key={idx}>
          <mesh geometry={geoms.bearing625} position={[sx, inY, 0 - ex * 14]}>
            <meshStandardMaterial color="#DDE1E5" metalness={0.9} roughness={0.18} wireframe={wire} />
          </mesh>
          <mesh geometry={geoms.bearing625} position={[sx, outY, 7 + ex * 10]}>
            <meshStandardMaterial color="#DDE1E5" metalness={0.9} roughness={0.18} wireframe={wire} />
          </mesh>
          <mesh geometry={geoms.shaft} position={[sx, inY, -2 + ex * 16]}>
            <meshStandardMaterial color="#CFD5DC" metalness={0.92} roughness={0.2} wireframe={wire} />
          </mesh>
        </React.Fragment>
      ))}

      {/* Elliptical gears at Z=14..20 */}
      <mesh ref={inGearRef} geometry={geoms.ellIn} position={[inX, inY, 14 + ex * 28]}>
        <meshStandardMaterial color="#3A404B" roughness={0.45} metalness={0.2} wireframe={wire} />
      </mesh>
      <mesh ref={outGearRef} geometry={geoms.ellOut} position={[outX, outY, 14 + ex * 28]}>
        <meshStandardMaterial color="#FF7020" roughness={0.4} metalness={0.25} wireframe={wire} />
      </mesh>

      {/* Calibration coupon beside rig */}
      <mesh geometry={geoms.coupon} position={[0, -82, 0]}>
        <meshStandardMaterial color={wire ? '#7198AE' : '#353C46'} roughness={0.55} wireframe={wire} />
      </mesh>

      {/* Shaft spacing guide */}
      <Line
        points={[
          [inX, inY, 24 + ex * 28],
          [outX, outY, 24 + ex * 28],
        ]}
        color="#7198AE"
        lineWidth={1.5}
      />
    </>
  );
};

export const TestRigWorkspace: React.FC = () => {
  const [mode, setMode] = useState<'assembled' | 'exploded' | 'drawing'>('assembled');
  const [running, setRunning] = useState(true);
  const [phiRad, setPhiRad] = useState(0);
  const [timerSec, setTimerSec] = useState(1800); // 30-minute virtual test countdown
  const [timerActive, setTimerActive] = useState(false);
  const [selectedPocket, setSelectedPocket] = useState(16.1);

  useEffect(() => {
    if (!timerActive) return;
    const id = setInterval(() => {
      setTimerSec((t) => (t > 0 ? t - 1 : 0));
    }, 1000);
    return () => clearInterval(id);
  }, [timerActive]);

  const kin = computeEllipticalPairKinematics({ phiRad, eccentricity: 0.4 });
  const revs = phiRad / (Math.PI * 2);

  return (
    <div className="sublab-layout">
      <aside className="sublab-sidebar">
        <div className="panel-header">
          <div>
            <div className="mono-label">TOLERANCE TEST BENCH</div>
            <h2 className="panel-title">TD-RIG-01 Test Rig</h2>
          </div>
        </div>

        <div className="validation-banner warn">
          <AlertTriangle size={14} />
          <span>
            Physical bearing & gear fit depends on FDM calibration, actual bearing OD tolerances, tooth-flank envelope accuracy, and material shrinkage. Elliptical gears here are visualization-grade.
          </span>
        </div>

        <div className="btn-group" style={{ marginBottom: 10 }}>
          {(['assembled', 'exploded', 'drawing'] as const).map((m) => (
            <button key={m} type="button" className={`eng-btn ${mode === m ? 'active' : ''}`} onClick={() => setMode(m)}>
              {m.toUpperCase()}
            </button>
          ))}
        </div>

        <div className="spec-grid">
          <div className="spec-row"><span>Baseplate</span><strong className="mono">170 × 110 × 12 mm (R4)</strong></div>
          <div className="spec-row"><span>Input / Output</span><strong className="mono">(53, 55) / (115.584, 55)</strong></div>
          <div className="spec-row"><span>Shaft Spacing</span><strong className="mono-accent">{TEST_RIG_SPECS.shaftSpacingMm} mm</strong></div>
          <div className="spec-row"><span>Bearings</span><strong className="mono">4× 625ZZ (Ø5×16×5 mm)</strong></div>
          <div className="spec-row"><span>Pocket / Shoulder</span><strong className="mono">Ø16.10 mm × 5 mm / 2 mm</strong></div>
          <div className="spec-row"><span>Gear Z-Plane</span><strong className="mono">Z14..Z20 mm</strong></div>
          <div className="spec-row"><span>Mounting Holes</span><strong className="mono">4× Ø4.5 mm</strong></div>
        </div>

        <div className="mono-label" style={{ marginTop: 10 }}>1 RPM ENDURANCE & REVOLUTION CONTROL</div>
        <div className="btn-row" style={{ marginTop: 6 }}>
          <button type="button" className="eng-btn" onClick={() => setRunning((r) => !r)}>
            {running ? <Pause size={13} /> : <Play size={13} />} {running ? 'Pause 1 RPM' : 'Run 1 RPM'}
          </button>
          <button
            type="button"
            className="eng-btn"
            onClick={() => {
              setRunning(false);
              setPhiRad((p) => p + Math.PI * 0.5);
            }}
          >
            +90° Step
          </button>
        </div>

        <label className="slider-field" style={{ marginTop: 8 }}>
          <div className="spec-row"><span>Manual Revolution Scrub</span><strong className="mono">{revs.toFixed(2)} rev</strong></div>
          <input
            type="range"
            min={0}
            max={Math.PI * 4}
            step={0.02}
            value={phiRad % (Math.PI * 4)}
            onChange={(e) => {
              setRunning(false);
              setPhiRad(Number(e.target.value));
            }}
          />
        </label>

        <div className="mono-label" style={{ marginTop: 10 }}>30-MIN VIRTUAL ENDURANCE TIMER</div>
        <div className="btn-row" style={{ marginTop: 4 }}>
          <span className="mono-time">
            {String(Math.floor(timerSec / 60)).padStart(2, '0')}:{String(timerSec % 60).padStart(2, '0')}
          </span>
          <button type="button" className="mini-btn" onClick={() => setTimerActive((v) => !v)}>
            {timerActive ? 'Stop' : 'Start'}
          </button>
          <button type="button" className="mini-btn" onClick={() => { setTimerActive(false); setTimerSec(1800); }}>
            <RotateCcw size={12} />
          </button>
        </div>

        <div className="mono-label" style={{ marginTop: 10 }}>BEARING-FIT CALIBRATION COUPON</div>
        <div className="btn-group" style={{ marginTop: 4 }}>
          {TEST_RIG_SPECS.calibrationCouponPocketsMm.map((p) => (
            <button key={p} type="button" className={`mini-btn ${selectedPocket === p ? 'active' : ''}`} onClick={() => setSelectedPocket(p)}>
              {p.toFixed(1)}
            </button>
          ))}
        </div>
        <p className="muted-p" style={{ marginTop: 4 }}>
          Selected pocket Ø{selectedPocket.toFixed(1)} mm for 16.00 mm nominal 625ZZ OD (clearance: {(selectedPocket - 16.0).toFixed(2)} mm).
        </p>

        <div className="mono-label" style={{ marginTop: 10 }}>VALIDATED SIMPLE STL EXPORTS</div>
        <div className="btn-row" style={{ marginTop: 6 }}>
          <button type="button" className="eng-btn accent" onClick={() => exportValidatedRigStl('baseplate')}>
            <Download size={13} /> Rig Baseplate STL
          </button>
          <button type="button" className="eng-btn" onClick={() => exportValidatedRigStl('coupon')}>
            <Download size={13} /> Coupon STL
          </button>
        </div>
      </aside>

      <div className="sublab-main">
        <div className="sublab-toolbar">
          <div className="live-metric-strip">
            <span>φ_in: {(((phiRad * 180) / Math.PI) % 360).toFixed(1)}°</span>
            <span>θ_out: {(((kin.thetaRad * 180) / Math.PI) % 360).toFixed(1)}°</span>
            <span className="mono-accent">Ratio: {kin.velocityRatio.toFixed(4)}×</span>
            <span>r_in + r_out = {kin.pitchRadiusSumMm.toFixed(3)} mm</span>
          </div>
        </div>
        <div style={{ flex: 1, minHeight: 420 }}>
          <Canvas camera={{ position: [0, -110, 150], fov: 38 }}>
            <TestRigScene3D mode={mode} phiRad={phiRad} running={running} onPhiUpdate={setPhiRad} />
          </Canvas>
        </div>
      </div>
    </div>
  );
};
