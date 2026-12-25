import React, { useMemo } from 'react';
import { Play, Pause, AlertTriangle } from 'lucide-react';
import { useViewportStore, DynamicsSubTab } from '../../stores/viewportStore';
import { useSimulationStore } from '../../stores/simulationStore';
import { useArchitectureStore } from '../../stores/architectureStore';
import { getArchitecture } from '../../architectures/architectureRegistry';
import {
  computeClockKinematics,
  computeDialMarkers,
  computeDialTicks,
  degToRad,
  formatClockTime,
  instantaneousSpeedRatio,
  radToDeg,
  transformAngleRad,
} from '../../simulation/clockMath';
import { EllipticalGearLab } from '../gearLaboratory/EllipticalGearLab';
import { CounterbalancePhysicsLab } from '../physicsLaboratory/CounterbalancePhysicsLab';
import { MechanicalHeartPanel } from '../mechanicalHeart/MechanicalHeartPanel';
import { ClockViewport } from '../../scenes/ClockViewport';

const SideBySideClocks: React.FC = () => {
  const uiSimSec = useSimulationStore((s) => s.uiSimulationSeconds);
  const eccentricity = useSimulationStore((s) => s.eccentricity);
  const setEccentricity = useSimulationStore((s) => s.setEccentricity);
  const isPlaying = useSimulationStore((s) => s.isPlaying);
  const togglePlay = useSimulationStore((s) => s.togglePlay);
  const speedMultiplier = useSimulationStore((s) => s.speedMultiplier);
  const setSpeedMultiplier = useSimulationStore((s) => s.setSpeedMultiplier);

  const activeArch = useArchitectureStore((s) => s.activeArchitecture);
  const archDef = getArchitecture(activeArch);

  const kin = computeClockKinematics(uiSimSec, eccentricity);
  const ticks = useMemo(() => computeDialTicks(eccentricity), [eccentricity]);
  const markers = useMemo(() => computeDialMarkers(eccentricity), [eccentricity]);

  const handLine = (angleDeg: number, len: number, color: string, width: number, dashed = false) => {
    const r = degToRad(angleDeg);
    return (
      <line
        x1={0}
        y1={0}
        x2={len * Math.sin(r)}
        y2={-len * Math.cos(r)}
        stroke={color}
        strokeWidth={width}
        strokeLinecap="round"
        strokeDasharray={dashed ? '3 2' : undefined}
      />
    );
  };

  // Sample velocity graph
  const curvePts = useMemo(() => {
    const pts = [];
    for (let deg = 0; deg <= 360; deg += 5) {
      const phi = degToRad(deg);
      pts.push({
        deg,
        ratio: instantaneousSpeedRatio(phi, eccentricity),
        thetaDeg: radToDeg(transformAngleRad(phi, eccentricity)),
      });
    }
    return pts;
  }, [eccentricity]);

  const cursorX = 32 + (kin.second.normalAngleDeg / 360) * 236;

  return (
    <div className="dynamics-stage">
      <div className="dynamics-top-banner">
        <div>
          <span className="mono-badge">{archDef.code}</span>{' '}
          <span className="mono-dim">
            {activeArch === 'A'
              ? 'All 3 non-linear speeds generated physically by 3 elliptical gear pairs.'
              : 'Seconds hand physically driven via Open-Heart elliptical gear pair; Hour & Minute computed in firmware.'}
          </span>
        </div>
        <div className="btn-row">
          <button type="button" className="eng-btn accent" onClick={togglePlay}>
            {isPlaying ? <Pause size={13} /> : <Play size={13} />} {isPlaying ? 'Pause' : 'Play'}
          </button>
          <button
            type="button"
            className={`eng-btn ${speedMultiplier === 1 ? 'active' : ''}`}
            onClick={() => setSpeedMultiplier(1)}
          >
            60s Real-Time Sweep
          </button>
          <button
            type="button"
            className={`eng-btn ${speedMultiplier === 10 ? 'active' : ''}`}
            onClick={() => setSpeedMultiplier(10)}
          >
            10× Cycle
          </button>
        </div>
      </div>

      {!archDef.dynamicEccentricitySupported && eccentricity !== 0.4 && (
        <div className="validation-banner warn" style={{ margin: '0 14px' }}>
          <AlertTriangle size={14} />
          <span>
            {archDef.code} is mechanically fixed at e = 0.40 in physical hardware. Current e = {eccentricity.toFixed(2)} represents a theoretical design exploration requiring newly cut physical gears and dial markings.
          </span>
        </div>
      )}

      <div className="dynamics-clocks-grid">
        {/* NORMAL LINEAR CLOCK */}
        <div className="physics-card">
          <div className="pane-badge">STANDARD LINEAR CLOCK (e = 0.00 · CONSTANT ω)</div>
          <svg viewBox="-120 -120 240 240" className="dynamics-clock-svg">
            <circle cx={0} cy={0} r={104} fill="#101318" stroke="#282E36" strokeWidth="1" />
            {Array.from({ length: 60 }).map((_, i) => {
              const a = degToRad(i * 6);
              const r1 = i % 5 === 0 ? 91 : 96;
              return (
                <line
                  key={i}
                  x1={r1 * Math.sin(a)}
                  y1={-r1 * Math.cos(a)}
                  x2={101 * Math.sin(a)}
                  y2={-101 * Math.cos(a)}
                  stroke={i % 5 === 0 ? '#9BA4AE' : '#59636F'}
                  strokeWidth={i % 5 === 0 ? 1.4 : 0.7}
                />
              );
            })}
            {Array.from({ length: 12 }).map((_, i) => {
              const a = degToRad(i * 30);
              return (
                <text key={i} x={78 * Math.sin(a)} y={-78 * Math.cos(a) + 3.5} textAnchor="middle" fill="#9BA4AE" fontSize="9.5" fontFamily="JetBrains Mono">
                  {i === 0 ? 12 : i}
                </text>
              );
            })}
            {handLine(kin.hour.normalAngleDeg, 52, '#A4B1BE', 3.2)}
            {handLine(kin.minute.normalAngleDeg, 74, '#F2F4F6', 2.2)}
            {handLine(kin.second.normalAngleDeg, 88, '#63B3D5', 1.2)}
            <circle cx={0} cy={0} r={3} fill="#F2F4F6" />
          </svg>
          <div className="spec-grid">
            <div className="spec-row"><span>Linear Time</span><strong className="mono">{formatClockTime(uiSimSec, true)}</strong></div>
            <div className="spec-row"><span>Second Angle φ</span><strong className="mono">{kin.second.normalAngleDeg.toFixed(2)}°</strong></div>
            <div className="spec-row"><span>Velocity Multiplier</span><strong className="mono">1.0000× (Constant)</strong></div>
          </div>
        </div>

        {/* DILATED CLOCK + POLAR VELOCITY HEATMAP */}
        <div className="physics-card">
          <div className="pane-badge">TIME / DILATION ({archDef.code} · e = {eccentricity.toFixed(2)})</div>
          <svg viewBox="-120 -120 240 240" className="dynamics-clock-svg">
            {/* Polar velocity heatmap perimeter ring */}
            {Array.from({ length: 72 }).map((_, i) => {
              const a0 = degToRad(i * 5);
              const a1 = degToRad((i + 1) * 5);
              const phi = degToRad(i * 5);
              const th0 = transformAngleRad(phi, eccentricity);
              const th1 = transformAngleRad(a1, eccentricity);
              const ratio = instantaneousSpeedRatio(phi, eccentricity);
              const color = ratio > 1.25 ? '#FF6B25' : ratio < 0.75 ? '#63B3D5' : '#59636F';
              void a0;
              return (
                <line
                  key={i}
                  x1={107 * Math.sin(th0)}
                  y1={-107 * Math.cos(th0)}
                  x2={107 * Math.sin(th1)}
                  y2={-107 * Math.cos(th1)}
                  stroke={color}
                  strokeWidth="3"
                  opacity={0.75}
                />
              );
            })}
            <circle cx={0} cy={0} r={104} fill="#101318" stroke="#282E36" strokeWidth="1" />
            {ticks.map((t) => {
              const a = t.dilatedAngleRad;
              const r1 = t.isMajorHour ? 91 : 96;
              return (
                <line
                  key={t.index}
                  x1={r1 * Math.sin(a)}
                  y1={-r1 * Math.cos(a)}
                  x2={101 * Math.sin(a)}
                  y2={-101 * Math.cos(a)}
                  stroke={t.isMajorHour ? '#F2F4F6' : '#59636F'}
                  strokeWidth={t.isMajorHour ? 1.4 : 0.7}
                />
              );
            })}
            {markers.map((m) => (
              <text key={m.marker} x={78 * Math.sin(m.dilatedAngleRad)} y={-78 * Math.cos(m.dilatedAngleRad) + 3.5} textAnchor="middle" fill="#F2F4F6" fontSize="9.5" fontFamily="JetBrains Mono">
                {m.label}
              </text>
            ))}
            {/* Normal ghost seconds hand */}
            {handLine(kin.second.normalAngleDeg, 88, '#63B3D5', 1.0, true)}
            {/* Actual dilated hands */}
            {handLine(kin.hour.dilatedAngleDeg, 52, '#A4B1BE', 3.2)}
            {handLine(kin.minute.dilatedAngleDeg, 74, '#F2F4F6', 2.2)}
            {handLine(kin.second.dilatedAngleDeg, 90, '#FF6B25', 1.6)}
            <circle cx={0} cy={0} r={3} fill="#FF6B25" />
          </svg>
          <div className="spec-grid">
            <div className="spec-row"><span>Dilated Second θ</span><strong className="mono-accent">{kin.second.dilatedAngleDeg.toFixed(2)}°</strong></div>
            <div className="spec-row"><span>Phase Offset (θ − φ)</span><strong className="mono">{(((kin.second.dilatedAngleDeg - kin.second.normalAngleDeg + 540) % 360) - 180).toFixed(2)}°</strong></div>
            <div className="spec-row"><span>Instant Speed Ratio</span><strong className="mono-accent">{kin.second.speedRatio.toFixed(4)}×</strong></div>
          </div>
        </div>

        {/* ECCENTRICITY + SPEED RATIO & POSITION CURVES */}
        <div className="physics-card">
          <div className="pane-badge">GOVERNING TRANSFORM & VELOCITY CURVES</div>
          <label className="slider-field">
            <div className="spec-row"><span>Eccentricity (e)</span><strong className="mono-accent">{eccentricity.toFixed(2)}</strong></div>
            <input type="range" min={0} max={0.5} step={0.01} value={eccentricity} onChange={(e) => setEccentricity(Number(e.target.value))} />
          </label>

          <svg viewBox="0 0 280 120" className="eng-chart-svg">
            <line x1={32} y1={12} x2={32} y2={98} stroke="#282E36" />
            <line x1={32} y1={98} x2={268} y2={98} stroke="#282E36" />
            <path
              d={curvePts
                .map((p, i) => {
                  const x = 32 + (p.deg / 360) * 236;
                  const y = 98 - (p.ratio / 2.6) * 84;
                  return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
                })
                .join(' ')}
              fill="none"
              stroke="#FF6B25"
              strokeWidth="1.6"
            />
            <path
              d={curvePts
                .map((p, i) => {
                  const x = 32 + (p.deg / 360) * 236;
                  const y = 98 - (p.thetaDeg / 360) * 84;
                  return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
                })
                .join(' ')}
              fill="none"
              stroke="#63B3D5"
              strokeWidth="1.2"
              strokeDasharray="3 2"
            />
            <line x1={cursorX} y1={12} x2={cursorX} y2={98} stroke="#F2F4F6" strokeWidth="1" />
            <text x={32} y={112} fill="#59636F" fontSize="8" fontFamily="JetBrains Mono">0° (12)</text>
            <text x={150} y={112} textAnchor="middle" fill="#59636F" fontSize="8" fontFamily="JetBrains Mono">180° (6)</text>
            <text x={268} y={112} textAnchor="end" fill="#59636F" fontSize="8" fontFamily="JetBrains Mono">360°</text>
          </svg>
          <div className="chart-legend">
            <span><i className="legend-dot orange" /> ω Ratio (0.4286×..2.3333×)</span>
            <span><i className="legend-dot blue" /> Dilated θ(φ)</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export const DynamicsWorkspace: React.FC = () => {
  const dynamicsTab = useViewportStore((s) => s.dynamicsTab);
  const setDynamicsTab = useViewportStore((s) => s.setDynamicsTab);

  return (
    <div className="workspace-tabbed-shell">
      <div className="subnav-bar">
        {(
          [
            ['dilation', 'Time Dilation & 60s Sweep'],
            ['mechanicalHeart', 'Mechanical Heart Experience'],
            ['gearLab', 'Elliptical Gear Simulator'],
            ['counterbalance', 'Counterbalance Physics'],
          ] as Array<[DynamicsSubTab, string]>
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            className={`subnav-btn ${dynamicsTab === id ? 'active' : ''}`}
            onClick={() => setDynamicsTab(id)}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="subnav-body">
        {dynamicsTab === 'dilation' && <SideBySideClocks />}
        {dynamicsTab === 'mechanicalHeart' && (
          <div className="mechanical-heart-split">
            <div className="mh-viewport-box">
              <ClockViewport />
            </div>
            <div className="mh-side-box">
              <MechanicalHeartPanel />
            </div>
          </div>
        )}
        {dynamicsTab === 'gearLab' && <EllipticalGearLab />}
        {dynamicsTab === 'counterbalance' && <CounterbalancePhysicsLab />}
      </div>
    </div>
  );
};
