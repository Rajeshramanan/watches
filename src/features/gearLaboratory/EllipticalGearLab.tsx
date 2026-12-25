import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Line } from '@react-three/drei';
import { RotateCcw, Microscope, Compass, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { BASELINE_ELLIPSE_GEAR_SPECS } from '../../data/clockSpecifications';
import { computeEllipticalPairKinematics } from '../../simulation/gearKinematics';
import {
  buildEllipticalGearContour,
  createEllipticalGearGeometry,
} from '../../geometry/ellipticalGear';
import { radToDeg, speedRatioExtrema } from '../../simulation/clockMath';
import { useSimulationStore } from '../../stores/simulationStore';
import { exportGearParametersCsv } from '../../utilities/exports';

const GearPairScene3D: React.FC<{
  eccentricity: number;
  toothCount: number;
  moduleMm: number;
  faceWidthMm: number;
  pressureAngleDeg: number;
  backlashMm: number;
  clearanceMm: number;
  phiRad: number;
  autoSpin: boolean;
  onPhiTick: (phi: number) => void;
}> = ({
  eccentricity,
  toothCount,
  moduleMm,
  faceWidthMm,
  pressureAngleDeg,
  backlashMm,
  clearanceMm,
  phiRad,
  autoSpin,
  onPhiTick,
}) => {
  const inRef = useRef<THREE.Mesh>(null);
  const outRef = useRef<THREE.Mesh>(null);
  const localPhi = useRef(phiRad);

  useEffect(() => {
    localPhi.current = phiRad;
  }, [phiRad]);

  const geoms = useMemo(() => {
    const gIn = createEllipticalGearGeometry({
      eccentricity,
      toothCount,
      moduleMm,
      faceWidthMm,
      pressureAngleDeg,
      backlashMm,
      clearanceMm,
      boreDiameterMm: 5,
      phaseOffsetPitches: 0,
    });
    const gOut = createEllipticalGearGeometry({
      eccentricity,
      toothCount,
      moduleMm,
      faceWidthMm,
      pressureAngleDeg,
      backlashMm,
      clearanceMm,
      boreDiameterMm: 5,
      phaseOffsetPitches: 0.5,
    });
    return { gIn, gOut };
  }, [eccentricity, toothCount, moduleMm, faceWidthMm, pressureAngleDeg, backlashMm, clearanceMm]);

  useEffect(() => {
    return () => {
      geoms.gIn.dispose();
      geoms.gOut.dispose();
    };
  }, [geoms]);

  const kin = computeEllipticalPairKinematics({
    phiRad,
    eccentricity,
    toothCount,
    moduleMm,
    faceWidthMm,
    pressureAngleDeg,
    backlashMm,
    clearanceMm,
  });

  const cd = kin.params.centreDistanceMm;

  useFrame((_, delta) => {
    if (autoSpin) {
      localPhi.current += delta * 0.85; // ~8 RPM visualization
      onPhiTick(localPhi.current);
    }
    const k = computeEllipticalPairKinematics({
      phiRad: localPhi.current,
      eccentricity,
      toothCount,
      moduleMm,
      faceWidthMm,
      pressureAngleDeg,
      backlashMm,
      clearanceMm,
    });
    if (inRef.current) inRef.current.rotation.z = k.inputGearRotationZ;
    if (outRef.current) outRef.current.rotation.z = k.outputGearRotationZ;
  });

  return (
    <>
      <color attach="background" args={['#0B0D10']} />
      <ambientLight intensity={0.65} />
      <directionalLight position={[80, 100, 140]} intensity={1.5} />
      <directionalLight position={[-90, -60, 80]} intensity={0.7} color="#7198AE" />
      <OrbitControls enableDamping dampingFactor={0.08} target={[0, 0, 0]} />

      {/* Input gear at (-cd/2, 0), Output gear at (+cd/2, 0) */}
      <mesh ref={inRef} geometry={geoms.gIn} position={[-cd * 0.5, 0, -faceWidthMm * 0.5]}>
        <meshStandardMaterial color="#3B424D" roughness={0.42} metalness={0.35} />
      </mesh>
      <mesh ref={outRef} geometry={geoms.gOut} position={[cd * 0.5, 0, -faceWidthMm * 0.5]}>
        <meshStandardMaterial color="#B28A45" roughness={0.32} metalness={0.68} />
      </mesh>

      {/* Focal shafts */}
      <mesh position={[-cd * 0.5, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[2.5, 2.5, faceWidthMm + 14, 16]} />
        <meshStandardMaterial color="#DDE1E5" metalness={0.9} roughness={0.2} />
      </mesh>
      <mesh position={[cd * 0.5, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[2.5, 2.5, faceWidthMm + 14, 16]} />
        <meshStandardMaterial color="#FF7020" metalness={0.6} roughness={0.3} />
      </mesh>

      {/* Line of centres */}
      <Line
        points={[
          [-cd * 0.5, 0, faceWidthMm * 0.5 + 1],
          [cd * 0.5, 0, faceWidthMm * 0.5 + 1],
        ]}
        color="#7198AE"
        lineWidth={1.5}
        dashed
        dashSize={3}
        gapSize={2}
      />
    </>
  );
};

export const EllipticalGearLab: React.FC = () => {
  const globalE = useSimulationStore((s) => s.eccentricity);
  const setGlobalE = useSimulationStore((s) => s.setEccentricity);

  const [e, setE] = useState<number>(BASELINE_ELLIPSE_GEAR_SPECS.eccentricity);
  const [toothCount, setToothCount] = useState<number>(BASELINE_ELLIPSE_GEAR_SPECS.toothCount);
  const [moduleMm, setModuleMm] = useState<number>(BASELINE_ELLIPSE_GEAR_SPECS.moduleMm);
  const [faceWidthMm, setFaceWidthMm] = useState<number>(BASELINE_ELLIPSE_GEAR_SPECS.faceWidthMm);
  const [pressureAngleDeg, setPressureAngleDeg] = useState<number>(
    BASELINE_ELLIPSE_GEAR_SPECS.pressureAngleDeg
  );
  const [backlashMm, setBacklashMm] = useState<number>(BASELINE_ELLIPSE_GEAR_SPECS.backlashMm);
  const [clearanceMm, setClearanceMm] = useState<number>(BASELINE_ELLIPSE_GEAR_SPECS.clearanceMm);

  const [phiRad, setPhiRad] = useState<number>(0);
  const [autoSpin, setAutoSpin] = useState<boolean>(true);
  const [viewMode, setViewMode] = useState<'dual' | '2d' | '3d'>('dual');
  const [showMicroscope, setShowMicroscope] = useState<boolean>(true);
  const [trackedTooth, setTrackedTooth] = useState<number>(0);
  const [showToothTrace, setShowToothTrace] = useState<boolean>(true);

  const contourIn = useMemo(
    () =>
      buildEllipticalGearContour({
        eccentricity: e,
        toothCount,
        moduleMm,
        faceWidthMm,
        pressureAngleDeg,
        backlashMm,
        clearanceMm,
        phaseOffsetPitches: 0,
      }),
    [e, toothCount, moduleMm, faceWidthMm, pressureAngleDeg, backlashMm, clearanceMm]
  );

  const contourOut = useMemo(
    () =>
      buildEllipticalGearContour({
        eccentricity: e,
        toothCount,
        moduleMm,
        faceWidthMm,
        pressureAngleDeg,
        backlashMm,
        clearanceMm,
        phaseOffsetPitches: 0.5,
      }),
    [e, toothCount, moduleMm, faceWidthMm, pressureAngleDeg, backlashMm, clearanceMm]
  );

  const kin = computeEllipticalPairKinematics({
    phiRad,
    eccentricity: e,
    toothCount,
    moduleMm,
    faceWidthMm,
    pressureAngleDeg,
    backlashMm,
    clearanceMm,
  });

  const extrema = speedRatioExtrema(e);
  const cd = kin.params.centreDistanceMm;
  const xInCenter = -cd * 0.5;
  const xOutCenter = cd * 0.5;

  const transformPts = (
    pts: Array<{ x: number; y: number }>,
    cx: number,
    cy: number,
    rotZ: number
  ) => {
    const c = Math.cos(rotZ);
    const s = Math.sin(rotZ);
    return pts
      .map((p) => {
        const rx = cx + p.x * c - p.y * s;
        const ry = cy - (p.x * s + p.y * c); // SVG +Y down
        return `${rx.toFixed(2)},${ry.toFixed(2)}`;
      })
      .join(' ');
  };

  // Geometric centers of each ellipse (located at (-c, 0) in local gear frame)
  const cOff = kin.params.focalOffsetMm;
  const geomInX = xInCenter + -cOff * Math.cos(kin.inputGearRotationZ);
  const geomInY = -(-cOff * Math.sin(kin.inputGearRotationZ));
  const geomOutX = xOutCenter + -cOff * Math.cos(kin.outputGearRotationZ);
  const geomOutY = -(-cOff * Math.sin(kin.outputGearRotationZ));

  // Contact point in SVG space
  const contactX = xInCenter + kin.inputFocalRadiusMm;
  const contactY = 0;

  // Tracked tooth locus (circular path around input focus!)
  const trackedStation = contourIn.toothStations[trackedTooth % contourIn.toothStations.length];
  const trackedWorldX =
    xInCenter +
    (trackedStation.x * Math.cos(kin.inputGearRotationZ) -
      trackedStation.y * Math.sin(kin.inputGearRotationZ));
  const trackedWorldY = -(
    trackedStation.x * Math.sin(kin.inputGearRotationZ) +
    trackedStation.y * Math.cos(kin.inputGearRotationZ)
  );
  const trackedRadius = Math.hypot(trackedStation.x, trackedStation.y);

  const resetBaseline = () => {
    setE(BASELINE_ELLIPSE_GEAR_SPECS.eccentricity);
    setToothCount(BASELINE_ELLIPSE_GEAR_SPECS.toothCount);
    setModuleMm(BASELINE_ELLIPSE_GEAR_SPECS.moduleMm);
    setFaceWidthMm(BASELINE_ELLIPSE_GEAR_SPECS.faceWidthMm);
    setPressureAngleDeg(BASELINE_ELLIPSE_GEAR_SPECS.pressureAngleDeg);
    setBacklashMm(BASELINE_ELLIPSE_GEAR_SPECS.backlashMm);
    setClearanceMm(BASELINE_ELLIPSE_GEAR_SPECS.clearanceMm);
  };

  // Contact tangent line endpoints
  const tanDx = Math.cos(kin.contactTangentAngleRad) * 28;
  const tanDy = -Math.sin(kin.contactTangentAngleRad) * 28;
  const presDx = Math.cos(kin.pressureLineAngleRad) * 24;
  const presDy = -Math.sin(kin.pressureLineAngleRad) * 24;

  return (
    <div className="sublab-layout">
      <aside className="sublab-sidebar">
        <div className="panel-header">
          <div>
            <div className="mono-label">NON-CIRCULAR KINEMATICS</div>
            <h2 className="panel-title">Elliptical Gear Laboratory</h2>
          </div>
          <button type="button" className="icon-btn" onClick={resetBaseline} title="Reset to TD-01 Baseline">
            <RotateCcw size={14} />
          </button>
        </div>

        <div className={`validation-banner ${kin.params.isBaselineValidated ? 'ok' : 'warn'}`}>
          {kin.params.isBaselineValidated ? <CheckCircle2 size={14} /> : <AlertTriangle size={14} />}
          <span>{kin.params.validationNote}</span>
        </div>

        <div className="control-stack">
          <label className="slider-field">
            <div className="spec-row">
              <span>Eccentricity (e)</span>
              <strong className="mono-accent">{e.toFixed(3)}</strong>
            </div>
            <input type="range" min={0} max={0.5} step={0.01} value={e} onChange={(ev) => setE(Number(ev.target.value))} />
          </label>

          <label className="slider-field">
            <div className="spec-row">
              <span>Tooth Count (N)</span>
              <strong className="mono">{toothCount}T</strong>
            </div>
            <input type="range" min={20} max={60} step={2} value={toothCount} onChange={(ev) => setToothCount(Number(ev.target.value))} />
          </label>

          <label className="slider-field">
            <div className="spec-row">
              <span>Module (m)</span>
              <strong className="mono">{moduleMm.toFixed(2)} mm</strong>
            </div>
            <input type="range" min={1.0} max={2.5} step={0.1} value={moduleMm} onChange={(ev) => setModuleMm(Number(ev.target.value))} />
          </label>

          <label className="slider-field">
            <div className="spec-row">
              <span>Face Width</span>
              <strong className="mono">{faceWidthMm.toFixed(1)} mm</strong>
            </div>
            <input type="range" min={3} max={12} step={0.5} value={faceWidthMm} onChange={(ev) => setFaceWidthMm(Number(ev.target.value))} />
          </label>

          <label className="slider-field">
            <div className="spec-row">
              <span>Cutter Pressure Angle</span>
              <strong className="mono">{pressureAngleDeg.toFixed(1)}°</strong>
            </div>
            <input type="range" min={14.5} max={25} step={0.5} value={pressureAngleDeg} onChange={(ev) => setPressureAngleDeg(Number(ev.target.value))} />
          </label>

          <label className="slider-field">
            <div className="spec-row">
              <span>Tangential Backlash</span>
              <strong className="mono">{backlashMm.toFixed(2)} mm</strong>
            </div>
            <input type="range" min={0} max={0.5} step={0.05} value={backlashMm} onChange={(ev) => setBacklashMm(Number(ev.target.value))} />
          </label>

          <label className="slider-field">
            <div className="spec-row">
              <span>Root-Tip Clearance</span>
              <strong className="mono">{clearanceMm.toFixed(2)} mm</strong>
            </div>
            <input type="range" min={0.1} max={0.4} step={0.05} value={clearanceMm} onChange={(ev) => setClearanceMm(Number(ev.target.value))} />
          </label>

          <label className="slider-field">
            <div className="spec-row">
              <span>Manual Input Angle φ</span>
              <strong className="mono">{(radToDeg(phiRad) % 360).toFixed(1)}°</strong>
            </div>
            <input
              type="range"
              min={0}
              max={Math.PI * 2}
              step={0.01}
              value={((phiRad % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)}
              onChange={(ev) => {
                setAutoSpin(false);
                setPhiRad(Number(ev.target.value));
              }}
            />
          </label>
        </div>

        <div className="btn-row">
          <button type="button" className="eng-btn" onClick={() => setAutoSpin((v) => !v)}>
            {autoSpin ? 'Pause Mesh' : 'Run Mesh'}
          </button>
          <button
            type="button"
            className="eng-btn accent"
            onClick={() => setGlobalE(e)}
            title="Apply current eccentricity to main TD-01 clock"
          >
            Apply e={e.toFixed(2)} to Clock
          </button>
        </div>

        <div className="muted-p" style={{ marginTop: 6 }}>
          Clock TD-01 reference currently at e = {globalE.toFixed(2)}.
        </div>

        <div className="spec-grid" style={{ marginTop: 10 }}>
          <div className="spec-row"><span>Major Semi-Axis (a)</span><strong className="mono">{kin.params.majorSemiAxisMm.toFixed(4)} mm</strong></div>
          <div className="spec-row"><span>Minor Semi-Axis (b)</span><strong className="mono">{kin.params.minorSemiAxisMm.toFixed(4)} mm</strong></div>
          <div className="spec-row"><span>Focal Offset (c)</span><strong className="mono">{kin.params.focalOffsetMm.toFixed(4)} mm</strong></div>
          <div className="spec-row"><span>Centre Distance (2a)</span><strong className="mono-accent">{kin.params.centreDistanceMm.toFixed(4)} mm</strong></div>
          <div className="spec-row"><span>Min / Max Focal R</span><strong className="mono">{kin.params.minFocalRadiusMm.toFixed(2)} / {kin.params.maxFocalRadiusMm.toFixed(2)} mm</strong></div>
          <div className="spec-row"><span>Speed Contrast</span><strong className="mono">{extrema.contrast.toFixed(4)}×</strong></div>
        </div>

        <button
          type="button"
          className="eng-btn"
          style={{ marginTop: 10, width: '100%' }}
          onClick={() =>
            exportGearParametersCsv({
              eccentricity: e,
              toothCount,
              moduleMm,
              faceWidthMm,
              pressureAngleDeg,
              backlashMm,
              clearanceMm,
            })
          }
        >
          Export Gear Parameter CSV
        </button>
      </aside>

      <div className="sublab-main">
        <div className="sublab-toolbar">
          <div className="btn-group">
            {(['dual', '2d', '3d'] as const).map((m) => (
              <button
                key={m}
                type="button"
                className={`mini-btn ${viewMode === m ? 'active' : ''}`}
                onClick={() => setViewMode(m)}
              >
                {m.toUpperCase()} VIEW
              </button>
            ))}
          </div>

          <div className="btn-group">
            <button
              type="button"
              className={`mini-btn ${showMicroscope ? 'active' : ''}`}
              onClick={() => setShowMicroscope((v) => !v)}
            >
              <Microscope size={12} /> Time Microscope
            </button>
            <button
              type="button"
              className={`mini-btn ${showToothTrace ? 'active' : ''}`}
              onClick={() => setShowToothTrace((v) => !v)}
            >
              <Compass size={12} /> Trace Tooth #{trackedTooth}
            </button>
            <input
              type="number"
              min={0}
              max={toothCount - 1}
              value={trackedTooth}
              onChange={(ev) => setTrackedTooth(Math.max(0, Math.min(toothCount - 1, Number(ev.target.value))))}
              className="eng-input"
              style={{ width: 54 }}
              aria-label="Tracked tooth index"
            />
          </div>

          <div className="live-metric-strip">
            <span>φ_in = {(radToDeg(phiRad) % 360).toFixed(1)}°</span>
            <span>θ_out = {(radToDeg(kin.thetaRad) % 360).toFixed(1)}°</span>
            <span>r_in = {kin.inputFocalRadiusMm.toFixed(2)} mm</span>
            <span>r_out = {kin.outputFocalRadiusMm.toFixed(2)} mm</span>
            <span className="mono-accent">ω_ratio = {kin.velocityRatio.toFixed(4)}×</span>
          </div>
        </div>

        <div className={`gearlab-stage mode-${viewMode}`}>
          {(viewMode === 'dual' || viewMode === '2d') && (
            <div className="gearlab-2d-pane">
              <div className="pane-badge">2D ORTHOGRAPHIC PITCH-CURVE & FOCUS ANALYSIS</div>
              <svg viewBox="-90 -62 180 124" className="gearlab-svg">
                {/* Centre-distance axis */}
                <line x1={xInCenter} y1={-48} x2={xInCenter} y2={48} stroke="#24282E" strokeWidth="0.4" />
                <line x1={xOutCenter} y1={-48} x2={xOutCenter} y2={48} stroke="#24282E" strokeWidth="0.4" />
                <line x1={xInCenter} y1={0} x2={xOutCenter} y2={0} stroke="#7198AE" strokeWidth="0.45" strokeDasharray="2 1.5" />

                {/* Tooth contours */}
                <polygon
                  points={transformPts(contourIn.outerPoints, xInCenter, 0, kin.inputGearRotationZ)}
                  fill="rgba(221,225,229,0.08)"
                  stroke="#DDE1E5"
                  strokeWidth="0.45"
                />
                <polygon
                  points={transformPts(contourOut.outerPoints, xOutCenter, 0, kin.outputGearRotationZ)}
                  fill="rgba(178,138,69,0.12)"
                  stroke="#B28A45"
                  strokeWidth="0.45"
                />

                {/* Pitch ellipses */}
                <polygon
                  points={transformPts(contourIn.pitchPoints, xInCenter, 0, kin.inputGearRotationZ)}
                  fill="none"
                  stroke="#7198AE"
                  strokeWidth="0.5"
                  strokeDasharray="2 1"
                />
                <polygon
                  points={transformPts(contourOut.pitchPoints, xOutCenter, 0, kin.outputGearRotationZ)}
                  fill="none"
                  stroke="#FF7020"
                  strokeWidth="0.5"
                  strokeDasharray="2 1"
                />

                {/* Tooth locus trace */}
                {showToothTrace && (
                  <>
                    <circle
                      cx={xInCenter}
                      cy={0}
                      r={trackedRadius}
                      fill="none"
                      stroke="#FF7020"
                      strokeWidth="0.35"
                      strokeDasharray="1.5 1.5"
                      opacity={0.7}
                    />
                    <circle cx={trackedWorldX} cy={trackedWorldY} r={1.8} fill="#FF7020" />
                  </>
                )}

                {/* Focal pivots vs Geometric centres (Focus-Point Discovery) */}
                <circle cx={xInCenter} cy={0} r={2.4} fill="#DDE1E5" />
                <circle cx={xOutCenter} cy={0} r={2.4} fill="#FF7020" />
                <circle cx={geomInX} cy={geomInY} r={1.5} fill="none" stroke="#7198AE" strokeWidth="0.6" />
                <circle cx={geomOutX} cy={geomOutY} r={1.5} fill="none" stroke="#7198AE" strokeWidth="0.6" />
                <line x1={xInCenter} y1={0} x2={geomInX} y2={geomInY} stroke="#7198AE" strokeWidth="0.4" />
                <line x1={xOutCenter} y1={0} x2={geomOutX} y2={geomOutY} stroke="#7198AE" strokeWidth="0.4" />

                {/* Contact point, common tangent, and force pressure line */}
                <line
                  x1={contactX - tanDx}
                  y1={contactY - tanDy}
                  x2={contactX + tanDx}
                  y2={contactY + tanDy}
                  stroke="#7198AE"
                  strokeWidth="0.55"
                />
                <line
                  x1={contactX - presDx}
                  y1={contactY - presDy}
                  x2={contactX + presDx}
                  y2={contactY + presDy}
                  stroke="#FF7020"
                  strokeWidth="0.7"
                />
                <circle cx={contactX} cy={contactY} r={1.6} fill="#FF7020" />

                {/* Labels */}
                <text x={xInCenter} y={53} textAnchor="middle" fill="#999DA3" fontSize="3.4" fontFamily="JetBrains Mono">
                  F_in (CCW) · r={kin.inputFocalRadiusMm.toFixed(1)}mm
                </text>
                <text x={xOutCenter} y={53} textAnchor="middle" fill="#FF7020" fontSize="3.4" fontFamily="JetBrains Mono">
                  F_out (CW) · r={kin.outputFocalRadiusMm.toFixed(1)}mm
                </text>
                <text x={0} y={-53} textAnchor="middle" fill="#7198AE" fontSize="3.4" fontFamily="JetBrains Mono">
                  CD = 2a = {cd.toFixed(3)} mm | r_in + r_out = {kin.pitchRadiusSumMm.toFixed(3)} mm
                </text>
              </svg>

              {showMicroscope && (
                <div className="time-microscope">
                  <div className="mono-label">TIME MICROSCOPE (CONTACT REGION)</div>
                  <svg
                    viewBox={`${(contactX - 14).toFixed(2)} -14 28 28`}
                    className="microscope-svg"
                  >
                    <polygon
                      points={transformPts(contourIn.outerPoints, xInCenter, 0, kin.inputGearRotationZ)}
                      fill="rgba(221,225,229,0.16)"
                      stroke="#DDE1E5"
                      strokeWidth="0.3"
                    />
                    <polygon
                      points={transformPts(contourOut.outerPoints, xOutCenter, 0, kin.outputGearRotationZ)}
                      fill="rgba(178,138,69,0.2)"
                      stroke="#B28A45"
                      strokeWidth="0.3"
                    />
                    <polygon
                      points={transformPts(contourIn.pitchPoints, xInCenter, 0, kin.inputGearRotationZ)}
                      fill="none"
                      stroke="#7198AE"
                      strokeWidth="0.25"
                      strokeDasharray="1 0.6"
                    />
                    <polygon
                      points={transformPts(contourOut.pitchPoints, xOutCenter, 0, kin.outputGearRotationZ)}
                      fill="none"
                      stroke="#FF7020"
                      strokeWidth="0.25"
                      strokeDasharray="1 0.6"
                    />
                    <circle cx={contactX} cy={0} r={0.8} fill="#FF7020" />
                  </svg>
                  <div className="microscope-stats">
                    <span>Backlash: {backlashMm.toFixed(2)} mm</span>
                    <span>Clearance: {clearanceMm.toFixed(2)} mm</span>
                  </div>
                </div>
              )}
            </div>
          )}

          {(viewMode === 'dual' || viewMode === '3d') && (
            <div className="gearlab-3d-pane">
              <div className="pane-badge">LIVE 3D MESHING PAIR (FOCUS-PIVOTED)</div>
              <Canvas camera={{ position: [0, -35, 115], fov: 38 }}>
                <GearPairScene3D
                  eccentricity={e}
                  toothCount={toothCount}
                  moduleMm={moduleMm}
                  faceWidthMm={faceWidthMm}
                  pressureAngleDeg={pressureAngleDeg}
                  backlashMm={backlashMm}
                  clearanceMm={clearanceMm}
                  phiRad={phiRad}
                  autoSpin={autoSpin}
                  onPhiTick={setPhiRad}
                />
              </Canvas>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
