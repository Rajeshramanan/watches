import React, { useState } from 'react';
import { Cpu, PowerOff, Zap, RotateCw, Cable, Compass } from 'lucide-react';
import { MOTOR_SPECS } from '../../data/clockSpecifications';
import { getArchitecture } from '../../architectures/architectureRegistry';
import { computeMotorTelemetry, MicrosteppingMode } from '../../simulation/motorModel';
import { formatClockTime } from '../../simulation/clockMath';
import { useSimulationStore } from '../../stores/simulationStore';
import { useAssemblyStore } from '../../stores/assemblyStore';
import { useArchitectureStore } from '../../stores/architectureStore';

export const ElectronicsMotorLab: React.FC = () => {
  const activeArch = useArchitectureStore((s) => s.activeArchitecture);
  const archDef = getArchitecture(activeArch);
  const [selectedNodeId, setSelectedNodeId] = useState<string>(archDef.electronicsNodes[3]?.id ?? archDef.electronicsNodes[0].id);
  const [showWiring, setShowWiring] = useState(true);

  const microstepping = useSimulationStore((s) => s.microstepping);
  const setMicrostepping = useSimulationStore((s) => s.setMicrostepping);
  const microstepQuantize = useSimulationStore((s) => s.microstepQuantize);
  const setMicrostepQuantize = useSimulationStore((s) => s.setMicrostepQuantize);
  const powerFailed = useSimulationStore((s) => s.powerFailed);
  const rtcOutageSec = useSimulationStore((s) => s.rtcElapsedDuringOutageSec);
  const catchingUp = useSimulationStore((s) => s.catchingUp);
  const uiSimSec = useSimulationStore((s) => s.uiSimulationSeconds);
  const triggerPowerFailure = useSimulationStore((s) => s.triggerPowerFailure);
  const restorePowerAndHome = useSimulationStore((s) => s.restorePowerAndHome);
  const stepSeconds = useSimulationStore((s) => s.stepSeconds);

  const backlashComp = useArchitectureStore((s) => s.electronicBacklashComp);
  const setBacklashComp = useArchitectureStore((s) => s.setElectronicBacklashComp);
  const backlashDeg = useArchitectureStore((s) => s.electronicBacklashDeg);
  const setBacklashDeg = useArchitectureStore((s) => s.setElectronicBacklashDeg);
  const accelLimit = useArchitectureStore((s) => s.electronicAccelLimitDegS2);
  const setAccelLimit = useArchitectureStore((s) => s.setElectronicAccelLimit);
  const maxSpeedRpm = useArchitectureStore((s) => s.electronicMaxSpeedRpm);
  const setMaxSpeedRpm = useArchitectureStore((s) => s.setElectronicMaxSpeedRpm);
  const homingState = useArchitectureStore((s) => s.independentHomingState);
  const triggerIndependentHoming = useArchitectureStore((s) => s.triggerIndependentHoming);

  const selectComponent = useAssemblyStore((s) => s.selectComponent);

  const selectedBlock =
    archDef.electronicsNodes.find((n) => n.id === selectedNodeId) ?? archDef.electronicsNodes[0];

  const mot = computeMotorTelemetry(microstepping, MOTOR_SPECS.nominalRpm);
  const quantizedSec = mot.quantizedSecondsTime(uiSimSec);
  const quantErrorMs = (uiSimSec - quantizedSec) * 1000;

  return (
    <div className="sublab-layout">
      <aside className="sublab-sidebar">
        <div className="panel-header">
          <div>
            <div className="mono-label">{archDef.code} · {archDef.shortLabel}</div>
            <h2 className="panel-title">Electronics, Firmware & Homing</h2>
          </div>
          <Cpu size={15} className="accent-icon" />
        </div>

        <div className="spec-grid">
          <div className="spec-row"><span>Motor Axes</span><strong className="mono-accent">{archDef.motorAxisCount}</strong></div>
          <div className="spec-row"><span>Homing Capability</span><strong className="mono">{archDef.homingCapability}</strong></div>
          <div className="spec-row"><span>Nominal Depth</span><strong className="mono">~{archDef.nominalDepthMm} mm</strong></div>
        </div>

        <div className="mono-label" style={{ marginTop: 12 }}>MICROSTEPPING RESOLUTION (200 STEPS/REV)</div>
        <div className="btn-group" style={{ marginTop: 6 }}>
          {([16, 32, 64] as MicrosteppingMode[]).map((m) => (
            <button
              key={m}
              type="button"
              className={`eng-btn ${microstepping === m ? 'active' : ''}`}
              onClick={() => setMicrostepping(m)}
            >
              1/{m}
            </button>
          ))}
        </div>

        <div className="spec-grid" style={{ marginTop: 8 }}>
          <div className="spec-row"><span>Steps / Rev</span><strong className="mono">{mot.microstepsPerRev}</strong></div>
          <div className="spec-row"><span>1 RPM Pulse Freq</span><strong className="mono-accent">{mot.stepPulseFrequencyHz.toFixed(6)} Hz</strong></div>
          <div className="spec-row"><span>Quantized Δ</span><strong className="mono">{quantErrorMs.toFixed(2)} ms</strong></div>
        </div>

        <label className="check-row" style={{ marginTop: 8 }}>
          <input type="checkbox" checked={microstepQuantize} onChange={(e) => setMicrostepQuantize(e.target.checked)} />
          <span>Simulate Quantized Microstep Stepping</span>
        </label>

        {/* Option C / B Firmware Controls */}
        {activeArch !== 'A' && (
          <div className="control-stack" style={{ marginTop: 12, paddingTop: 10, borderTop: '1px solid #282E36' }}>
            <div className="mono-label">FIRMWARE MOTION & CALIBRATION ({archDef.code})</div>
            <label className="slider-field">
              <div className="spec-row"><span>Accel Limit</span><strong className="mono">{accelLimit} °/s²</strong></div>
              <input type="range" min={30} max={540} step={10} value={accelLimit} onChange={(e) => setAccelLimit(Number(e.target.value))} />
            </label>
            <label className="slider-field">
              <div className="spec-row"><span>Max Slew Speed</span><strong className="mono">{maxSpeedRpm} RPM</strong></div>
              <input type="range" min={2} max={30} step={1} value={maxSpeedRpm} onChange={(e) => setMaxSpeedRpm(Number(e.target.value))} />
            </label>
            <label className="check-row">
              <input type="checkbox" checked={backlashComp} onChange={(e) => setBacklashComp(e.target.checked)} />
              <span>Firmware Backlash Compensation</span>
            </label>
            <label className="slider-field">
              <div className="spec-row"><span>Gear Backlash Model</span><strong className="mono">{backlashDeg.toFixed(2)}°</strong></div>
              <input type="range" min={0} max={1.5} step={0.05} value={backlashDeg} onChange={(e) => setBacklashDeg(Number(e.target.value))} />
            </label>
            <div className="btn-row">
              <button type="button" className="mini-btn" onClick={() => stepSeconds(-60)}>Manual -1m</button>
              <button type="button" className="mini-btn" onClick={() => stepSeconds(60)}>Manual +1m</button>
            </div>
          </div>
        )}

        {/* Architecture-Specific Power Loss & Homing */}
        <div className="mono-label" style={{ marginTop: 12 }}>POWER-LOSS & HOMING ({archDef.code})</div>
        <div className="btn-row" style={{ marginTop: 6 }}>
          {!powerFailed ? (
            <button type="button" className="eng-btn warn" onClick={triggerPowerFailure}>
              <PowerOff size={13} /> Simulate Power Failure
            </button>
          ) : (
            <button type="button" className="eng-btn accent" onClick={restorePowerAndHome}>
              <Zap size={13} /> Restore Power & Recover
            </button>
          )}
        </div>

        {activeArch !== 'A' && (
          <div className="btn-row" style={{ marginTop: 6 }}>
            <button type="button" className="mini-btn" onClick={() => triggerIndependentHoming('minute')}>
              <Compass size={11} /> Home Min ({homingState.minute})
            </button>
            <button type="button" className="mini-btn" onClick={() => triggerIndependentHoming('hour')}>
              Home Hr ({homingState.hour})
            </button>
            <button type="button" className="mini-btn accent" onClick={() => triggerIndependentHoming('all')}>
              Home H + M
            </button>
          </div>
        )}

        <div className="spec-grid" style={{ marginTop: 8 }}>
          <div className="spec-row"><span>System State</span><strong className={powerFailed ? 'text-warn' : catchingUp ? 'mono-accent' : 'text-ok'}>{powerFailed ? 'OUTAGE (FROZEN)' : catchingUp ? 'MOTOR CATCH-UP' : 'SYNCHRONIZED'}</strong></div>
          <div className="spec-row"><span>Clock Time</span><strong className="mono">{formatClockTime(uiSimSec, true)}</strong></div>
          <div className="spec-row"><span>DS3231 RTC Delta</span><strong className="mono-accent">+{rtcOutageSec.toFixed(1)} s</strong></div>
        </div>
      </aside>

      <div className="sublab-main">
        <div className="sublab-toolbar">
          <div className="mono-label">{archDef.code} ELECTRONICS ARCHITECTURE — CLICK MODULE TO INSPECT</div>
          <button type="button" className={`mini-btn ${showWiring ? 'active' : ''}`} onClick={() => setShowWiring((v) => !v)}>
            <Cable size={12} /> {showWiring ? 'Hide Routing' : 'Show Routing'}
          </button>
        </div>

        <div className="electronics-stage">
          <svg viewBox="0 0 670 245" className="electronics-svg">
            {showWiring && (
              <g strokeWidth="1.7" fill="none">
                {archDef.electronicsWires.map((w, i) => (
                  <path key={i} d={w.d} stroke={w.color} strokeDasharray={w.dashed ? '4 2' : undefined} />
                ))}
              </g>
            )}

            {archDef.electronicsNodes.map((b) => {
              const active = selectedBlock.id === b.id;
              return (
                <g
                  key={b.id}
                  className="svg-clickable"
                  onClick={() => {
                    setSelectedNodeId(b.id);
                    selectComponent(b.componentId);
                  }}
                >
                  <rect
                    x={b.x}
                    y={b.y}
                    width={b.w}
                    height={b.h}
                    fill={active ? '#1C222B' : '#14181D'}
                    stroke={active ? '#FF6B25' : '#282E36'}
                    strokeWidth={active ? 1.8 : 1}
                  />
                  <text x={b.x + 10} y={b.y + 20} fill="#F2F4F6" fontSize="11" fontWeight="600" fontFamily="Inter">
                    {b.label}
                  </text>
                  <text x={b.x + 10} y={b.y + 36} fill="#9BA4AE" fontSize="9.5" fontFamily="JetBrains Mono">
                    {b.sub}
                  </text>
                </g>
              );
            })}
          </svg>

          <div className="electronics-detail-card">
            <div className="spec-row">
              <span className="mono-accent">{selectedBlock.label}</span>
              <span className="mono-dim">3D ID: {selectedBlock.componentId}</span>
            </div>
            <p className="muted-p" style={{ marginTop: 6 }}>{selectedBlock.details}</p>
            <div className="validation-banner warn" style={{ marginTop: 8 }}>
              <RotateCw size={14} />
              <span>{archDef.homingDescription}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
