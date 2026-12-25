import React, { useState } from 'react';
import { Focus, Layers, Activity, Info } from 'lucide-react';
import { getArchitecture } from '../../architectures/architectureRegistry';
import { computeFullTransmission } from '../../simulation/transmission';
import { computeHybridTransmission } from '../../simulation/hybridTransmission';
import { formatClockTime } from '../../simulation/clockMath';
import { useAssemblyStore } from '../../stores/assemblyStore';
import { useSimulationStore } from '../../stores/simulationStore';
import { useViewportStore } from '../../stores/viewportStore';
import { useArchitectureStore } from '../../stores/architectureStore';
import { TelemetryCharts } from './TelemetryCharts';

export const ComponentInspector: React.FC = () => {
  const [tab, setTab] = useState<'inspect' | 'telemetry' | 'stackup'>('inspect');

  const activeArch = useArchitectureStore((s) => s.activeArchitecture);
  const archDef = getArchitecture(activeArch);

  const selectedId = useAssemblyStore((s) => s.selectedComponentId);
  const selectComponent = useAssemblyStore((s) => s.selectComponent);
  const requestFocusComponent = useAssemblyStore((s) => s.requestFocusComponent);
  const highlightedStackupId = useAssemblyStore((s) => s.highlightedStackupId);
  const setHighlightedStackupId = useAssemblyStore((s) => s.setHighlightedStackupId);

  const uiSimSec = useSimulationStore((s) => s.uiSimulationSeconds);
  const eccentricity = useSimulationStore((s) => s.eccentricity);
  const viewMode = useViewportStore((s) => s.viewMode);
  const clipZMm = useViewportStore((s) => s.clipZMm);
  const setClipValue = useViewportStore((s) => s.setClipValue);
  const setViewMode = useViewportStore((s) => s.setViewMode);

  const openHeartAlphaDeg = useArchitectureStore((s) => s.openHeartAlphaDeg);
  const txA = computeFullTransmission(uiSimSec, eccentricity);
  const txB = computeHybridTransmission(uiSimSec, eccentricity, openHeartAlphaDeg);
  const activeClock = activeArch === 'A' ? txA.clock : txB.clock;

  const selected = selectedId
    ? archDef.components.find((c) => c.id === selectedId) ?? null
    : null;

  const getLiveMotion = () => {
    if (!selected) return null;
    if (selected.id.includes('hour-hand') || selected.id.includes('hour-tube') || selected.id === 'elliptical-hour-out' || selected.id === 'hyb-hr-driven') {
      return {
        angleDeg: `${activeClock.hour.dilatedAngleDeg.toFixed(2)}° (dilated)`,
        velocity: `${activeClock.hour.instantaneousOutputRpm.toFixed(6)} RPM (${activeClock.hour.speedRatio.toFixed(4)}×)`,
      };
    }
    if (selected.id.includes('minute-hand') || selected.id.includes('minute-tube') || selected.id === 'elliptical-minute-out' || selected.id === 'hyb-min-driven') {
      return {
        angleDeg: `${activeClock.minute.dilatedAngleDeg.toFixed(2)}° (dilated)`,
        velocity: `${activeClock.minute.instantaneousOutputRpm.toFixed(5)} RPM (${activeClock.minute.speedRatio.toFixed(4)}×)`,
      };
    }
    if (selected.id.includes('second-hand') || selected.id.includes('second-rod') || selected.id === 'elliptical-second-out') {
      return {
        angleDeg: `${activeClock.second.dilatedAngleDeg.toFixed(2)}° (dilated)`,
        velocity: `${activeClock.second.instantaneousOutputRpm.toFixed(4)} RPM (${activeClock.second.speedRatio.toFixed(4)}×)`,
      };
    }
    if (selected.id === 'elliptical-second-in' && activeArch === 'B') {
      return {
        angleDeg: `${((((txB.motors.secondsShaftAngleRad * 180) / Math.PI) % 360) + 360) % 360 | 0}° (const 1 RPM)`,
        velocity: `+1.0000 RPM (CCW constant input, ratio ${txB.clock.second.speedRatio.toFixed(4)}×)`,
      };
    }
    if (activeArch === 'A' && selected.shaftId && selected.shaftId in txA.shafts) {
      const sh = txA.shafts[selected.shaftId as keyof typeof txA.shafts];
      const deg = (((sh.angleRad * 180) / Math.PI) % 360 + 360) % 360;
      return {
        angleDeg: `${deg.toFixed(2)}°`,
        velocity: `${sh.rpm >= 0 ? '+' : ''}${sh.rpm.toFixed(5)} RPM (${sh.direction})`,
      };
    }
    return { angleDeg: 'Mounted / Driven', velocity: `${archDef.code} Axis` };
  };

  const liveMotion = getLiveMotion();

  return (
    <aside className="lab-panel lab-inspector" aria-label="Engineering Inspector">
      <div className="inspector-tabs">
        <button
          type="button"
          className={`insp-tab ${tab === 'inspect' ? 'active' : ''}`}
          onClick={() => setTab('inspect')}
        >
          <Info size={12} /> Inspector
        </button>
        <button
          type="button"
          className={`insp-tab ${tab === 'telemetry' ? 'active' : ''}`}
          onClick={() => setTab('telemetry')}
        >
          <Activity size={12} /> Telemetry
        </button>
        <button
          type="button"
          className={`insp-tab ${tab === 'stackup' ? 'active' : ''}`}
          onClick={() => setTab('stackup')}
        >
          <Layers size={12} /> Z-Stack
        </button>
      </div>

      <div className="inspector-body">
        {tab === 'inspect' && (
          <>
            {selected ? (
              <div className="inspector-part">
                <div className="part-header">
                  <div>
                    <div className="mono-accent">{selected.partNumber}</div>
                    <h3 className="part-title">{selected.name}</h3>
                  </div>
                  <button
                    type="button"
                    className="icon-btn"
                    title="Focus camera on part"
                    onClick={() => requestFocusComponent(selected.id)}
                  >
                    <Focus size={14} />
                  </button>
                </div>

                <div className="part-preview-box">
                  <svg viewBox="0 0 150 68" className="part-preview-svg">
                    <circle cx="102" cy="34" r="22" fill="none" stroke="#282E36" strokeDasharray="3 2" />
                    <ellipse
                      cx="102"
                      cy="34"
                      rx={selected.id.includes('elliptical') ? 20 : 15}
                      ry={selected.id.includes('elliptical') ? 17 : 15}
                      fill="rgba(255,107,37,0.08)"
                      stroke="#FF6B25"
                      strokeWidth="1.2"
                      transform={`rotate(${((uiSimSec * 12) % 360).toFixed(1)} 102 34)`}
                    />
                    <circle cx="102" cy="34" r="2.5" fill="#F2F4F6" />
                    <text x="8" y="22" fill="#59636F" fontSize="8" fontFamily="JetBrains Mono">
                      Z: {selected.nominalZRangeMm[0]}..{selected.nominalZRangeMm[1]} mm
                    </text>
                    <text x="8" y="36" fill="#9BA4AE" fontSize="8" fontFamily="JetBrains Mono">
                      {archDef.code} · {selected.shaftId ? `AXIS ${selected.shaftId}` : 'STRUCT'}
                    </text>
                  </svg>
                </div>

                <div className="spec-grid">
                  <div className="spec-row"><span>Category</span><strong>{selected.category}</strong></div>
                  <div className="spec-row"><span>Material</span><strong>{selected.material}</strong></div>
                  <div className="spec-row"><span>Dimensions</span><strong className="mono">{selected.dimensionsMm}</strong></div>
                  {selected.toothCount && (
                    <div className="spec-row"><span>Teeth / Mod</span><strong className="mono">{selected.toothCount}T · m={selected.gearModuleMm} mm</strong></div>
                  )}
                  {liveMotion && (
                    <>
                      <div className="spec-row"><span>Angle</span><strong className="mono">{liveMotion.angleDeg}</strong></div>
                      <div className="spec-row"><span>Velocity</span><strong className="mono">{liveMotion.velocity}</strong></div>
                    </>
                  )}
                  <div className="spec-row"><span>Sourcing</span><strong>{selected.sourcingStatus}</strong></div>
                  <div className="spec-row"><span>Status</span><strong className={selected.designStatus === 'Mathematically Verified' ? 'text-ok' : 'text-warn'}>{selected.designStatus}</strong></div>
                </div>

                <div className="part-block">
                  <div className="mono-label">ENGINEERING PURPOSE</div>
                  <p className="muted-p">{selected.engineeringFunction}</p>
                </div>

                <div className="part-block">
                  <div className="mono-label">NOTES</div>
                  <p className="muted-p">{selected.notes}</p>
                </div>

                {selected.connectedComponents.length > 0 && (
                  <div className="part-block">
                    <div className="mono-label">CONNECTED INTERFACES</div>
                    <div className="chip-list">
                      {selected.connectedComponents.map((cid) => (
                        <button
                          key={cid}
                          type="button"
                          className="part-chip"
                          onClick={() => selectComponent(cid)}
                        >
                          {archDef.components.find((c) => c.id === cid)?.name ?? cid}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="inspector-overview">
                <div className="mono-label">{archDef.code} · ARCHITECTURE SUMMARY</div>
                <div className="live-time-readout">{formatClockTime(uiSimSec, true)}</div>
                <p className="muted-p">{archDef.summary}</p>

                <div className="spec-grid">
                  <div className="spec-row"><span>Architecture</span><strong className="mono-accent">{archDef.shortLabel}</strong></div>
                  <div className="spec-row"><span>Elliptical Gears</span><strong className="mono">{archDef.ellipticalGearCount}</strong></div>
                  <div className="spec-row"><span>Motor Axes</span><strong className="mono">{archDef.motorAxisCount}</strong></div>
                  <div className="spec-row"><span>Est. Packaging Depth</span><strong className="mono">~{archDef.nominalDepthMm} mm</strong></div>
                  <div className="spec-row"><span>Homing Capability</span><strong className="mono">{archDef.homingCapability}</strong></div>
                  <div className="spec-row"><span>Second Hand θ</span><strong className="mono-accent">{activeClock.second.dilatedAngleDeg.toFixed(2)}° ({activeClock.second.speedRatio.toFixed(3)}×)</strong></div>
                </div>

                <TelemetryCharts />
              </div>
            )}
          </>
        )}

        {tab === 'telemetry' && (
          <div className="inspector-telemetry">
            <div className="mono-label">{archDef.code} CALCULATED TELEMETRY</div>
            <div className="spec-grid">
              <div className="spec-row"><span>Simulated Time</span><strong className="mono">{formatClockTime(uiSimSec, true)}</strong></div>
              <div className="spec-row"><span>Eccentricity e</span><strong className="mono">{eccentricity.toFixed(3)}</strong></div>
              <div className="spec-row"><span>Seconds Ratio</span><strong className="mono-accent">{activeClock.second.speedRatio.toFixed(4)}×</strong></div>
              <div className="spec-row"><span>Minutes Ratio</span><strong className="mono">{activeClock.minute.speedRatio.toFixed(4)}×</strong></div>
              <div className="spec-row"><span>Hours Ratio</span><strong className="mono">{activeClock.hour.speedRatio.toFixed(4)}×</strong></div>
            </div>
            <TelemetryCharts />
          </div>
        )}

        {tab === 'stackup' && (
          <div className="inspector-stackup">
            <div className="stackup-head">
              <div>
                <div className="mono-label">{archDef.code} AXIAL Z-STACK (~{archDef.nominalDepthMm} MM)</div>
                <div className="muted-p">{archDef.depthTargetNote}</div>
              </div>
              <button
                type="button"
                className={`mini-btn ${viewMode === 'crossSection' ? 'active' : ''}`}
                onClick={() => setViewMode(viewMode === 'crossSection' ? 'cinematic' : 'crossSection')}
              >
                {viewMode === 'crossSection' ? 'Exit Cut' : 'Section Cut'}
              </button>
            </div>

            {viewMode === 'crossSection' && (
              <div className="clip-control">
                <div className="spec-row">
                  <span>Z Clipping Plane</span>
                  <strong className="mono-accent">{clipZMm.toFixed(1)} mm</strong>
                </div>
                <input
                  type="range"
                  min={-35}
                  max={115}
                  step={0.5}
                  value={clipZMm}
                  onChange={(e) => setClipValue('z', Number(e.target.value))}
                />
              </div>
            )}

            <div className="stackup-table">
              {archDef.stackup.map((layer) => {
                const isActive = highlightedStackupId === layer.id;
                return (
                  <button
                    key={layer.id}
                    type="button"
                    className={`stackup-row ${isActive ? 'active' : ''}`}
                    onClick={() => {
                      setHighlightedStackupId(isActive ? null : layer.id);
                      if (viewMode === 'crossSection') {
                        const zShift = activeArch === 'B' ? 60 : 0;
                        setClipValue('z', layer.endZMm + zShift + 0.5);
                      }
                    }}
                  >
                    <span className="stackup-name">{layer.name}</span>
                    <span className="mono stackup-z">
                      {layer.startZMm}..{layer.endZMm}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};
