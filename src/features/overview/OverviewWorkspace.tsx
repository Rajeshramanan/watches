import React, { useRef, useState } from 'react';
import * as THREE from 'three';
import { Columns, SlidersHorizontal, PlayCircle, ChevronDown, ChevronUp, Heart } from 'lucide-react';
import { ClockViewport } from '../../scenes/ClockViewport';
import { getArchitecture } from '../../architectures/architectureRegistry';
import { useArchitectureStore, HybridDialMode } from '../../stores/architectureStore';
import { useSettingsStore } from '../../stores/settingsStore';
import { useSimulationStore } from '../../stores/simulationStore';
import { useViewportStore } from '../../stores/viewportStore';
import { formatClockTime } from '../../simulation/clockMath';
import { computeFullTransmission } from '../../simulation/transmission';
import { computeHybridTransmission } from '../../simulation/hybridTransmission';
import { FloatingEngineeringToolbar } from '../engineeringViewport/FloatingEngineeringToolbar';
import { SimulationDock } from '../engineeringViewport/SimulationDock';
import { MechanicalHeartPanel } from '../mechanicalHeart/MechanicalHeartPanel';

export const OverviewWorkspace: React.FC = () => {
  const [telemetryExpanded, setTelemetryExpanded] = useState(false);
  const [heartDrawerOpen, setHeartDrawerOpen] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const exportGroupRef = useRef<THREE.Group | null>(null);

  const activeArch = useArchitectureStore((s) => s.activeArchitecture);
  const hybridDialMode = useArchitectureStore((s) => s.hybridDialMode);
  const setHybridDialMode = useArchitectureStore((s) => s.setHybridDialMode);
  const openHeartAlphaDeg = useArchitectureStore((s) => s.openHeartAlphaDeg);
  const mechanicalHeartMode = useArchitectureStore((s) => s.mechanicalHeartMode);
  const setMechanicalHeartMode = useArchitectureStore((s) => s.setMechanicalHeartMode);

  const finishVariant = useSettingsStore((s) => s.finishVariant);
  const setFinishVariant = useSettingsStore((s) => s.setFinishVariant);

  const uiSimSec = useSimulationStore((s) => s.uiSimulationSeconds);
  const eccentricity = useSimulationStore((s) => s.eccentricity);
  const speedMultiplier = useSimulationStore((s) => s.speedMultiplier);

  const setActiveSection = useViewportStore((s) => s.setActiveSection);
  const setComparisonMode = useViewportStore((s) => s.setComparisonMode);
  const setCinematicTourOpen = useViewportStore((s) => s.setCinematicTourOpen);
  const triggerCameraPreset = useViewportStore((s) => s.triggerCameraPreset);

  const archDef = getArchitecture(activeArch);

  const txA = computeFullTransmission(uiSimSec, eccentricity);
  const txB = computeHybridTransmission(uiSimSec, eccentricity, openHeartAlphaDeg);
  const activeClock = activeArch === 'A' ? txA.clock : txB.clock;

  const handleOpenMechanicalHeart = () => {
    const next = !heartDrawerOpen;
    setHeartDrawerOpen(next);
    if (activeArch === 'B') {
      setMechanicalHeartMode(next);
      if (next) {
        setHybridDialMode('open-heart');
        triggerCameraPreset('openHeart');
      } else {
        triggerCameraPreset('reset');
      }
    }
  };

  return (
    <div className="overview-shell">
      <div className="overview-viewport">
        <ClockViewport
          onCanvasReady={(c) => {
            canvasRef.current = c;
          }}
          exportGroupRef={exportGroupRef}
        />

        {/* LEVEL 1 — COMPACT MINIMAL OVERVIEW CARD */}
        <div className="overview-hero-card">
          <div className="mono-label">
            {archDef.code} / {activeArch === 'B' ? 'HYBRID OPEN-HEART' : archDef.shortLabel}
          </div>
          <h1 className="overview-headline">TIME, REENGINEERED.</h1>
          <p className="overview-sub">
            {activeArch === 'B'
              ? 'A mechanical heartbeat. A computational mind.'
              : 'Single constant-speed motor. Triple mechanical elliptical transmission.'}
          </p>
          <div className="overview-ratio-line">
            0.43–2.33× ANGULAR VELOCITY · TIME IS CONSTANT. MOTION IS NOT.
          </div>

          <div className="overview-level1-grid">
            <div>
              <span>ELLIPTICAL GEARS</span>
              <strong>{archDef.ellipticalGearCount}</strong>
            </div>
            <div>
              <span>MOTOR AXES</span>
              <strong>{archDef.motorAxisCount}</strong>
            </div>
            <div>
              <span>EST. DEPTH</span>
              <strong>~{archDef.nominalDepthMm} mm</strong>
            </div>
            <div>
              <span>ROUND GEARS</span>
              <strong>{archDef.roundGearCount}</strong>
            </div>
          </div>

          {/* Dial Configuration + Finish Switch */}
          {activeArch === 'B' && (
            <div className="overview-ctx-box">
              <div className="spec-row">
                <span className="mono-label">DIAL CONFIGURATION</span>
                <div className="btn-group">
                  {(['stealth', 'gold'] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      className={`mini-btn ${finishVariant === f ? 'active' : ''}`}
                      onClick={() => setFinishVariant(f)}
                    >
                      {f === 'stealth' ? 'Stealth' : 'Gold'}
                    </button>
                  ))}
                </div>
              </div>
              <div className="btn-group" style={{ marginTop: 6 }}>
                {(
                  [
                    ['closed', 'Closed'],
                    ['open-heart', 'Open-Heart'],
                    ['skeleton', 'Skeleton'],
                    ['transparent', 'Transparent'],
                  ] as Array<[HybridDialMode, string]>
                ).map(([m, label]) => (
                  <button
                    key={m}
                    type="button"
                    className={`mini-btn ${hybridDialMode === m ? 'active' : ''}`}
                    onClick={() => setHybridDialMode(m)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="overview-cta-row">
            {activeArch === 'B' && (
              <button
                type="button"
                className={`eng-btn ${mechanicalHeartMode || heartDrawerOpen ? 'accent' : ''}`}
                onClick={handleOpenMechanicalHeart}
              >
                <Heart size={13} /> Mechanical Heart
              </button>
            )}
            <button
              type="button"
              className="eng-btn accent"
              onClick={() => setActiveSection('assembly')}
            >
              <SlidersHorizontal size={13} /> Inspect Assembly
            </button>
            <button
              type="button"
              className="eng-btn"
              onClick={() => setComparisonMode(true)}
            >
              <Columns size={13} /> Compare A / B
            </button>
            <button
              type="button"
              className="eng-btn"
              onClick={() => setCinematicTourOpen(true)}
            >
              <PlayCircle size={13} /> Guided Tour
            </button>
          </div>
        </div>

        {/* Floating Mechanical Heart & Dial Designer Drawer */}
        {heartDrawerOpen && (
          <div className="floating-mh-drawer">
            <MechanicalHeartPanel
              onClose={() => {
                setHeartDrawerOpen(false);
                setMechanicalHeartMode(false);
                triggerCameraPreset('reset');
              }}
            />
          </div>
        )}

        {/* HIGH-DENSITY LIVE TELEMETRY STRIP + EXPANDABLE DRAWER */}
        <div className="telemetry-strip-wrap">
          <div className="telemetry-strip">
            <div><span>TIME</span><strong>{formatClockTime(uiSimSec, true)}</strong></div>
            <div><span>ARCH</span><strong className="mono-accent">{archDef.code}</strong></div>
            <div><span>SEC θ</span><strong>{activeClock.second.dilatedAngleDeg.toFixed(1)}°</strong></div>
            <div><span>RATIO</span><strong className="mono-accent">{activeClock.second.speedRatio.toFixed(3)}×</strong></div>
            <div><span>e</span><strong>{eccentricity.toFixed(2)}</strong></div>
            <div><span>SPEED</span><strong>{speedMultiplier}×</strong></div>
            <button
              type="button"
              className="icon-btn-xs"
              onClick={() => setTelemetryExpanded((v) => !v)}
              title="Expand architecture telemetry"
            >
              {telemetryExpanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
            </button>
          </div>

          {telemetryExpanded && (
            <div className="telemetry-drawer">
              {activeArch === 'A' ? (
                <div className="spec-grid">
                  <div className="spec-row"><span>Master Motor</span><strong className="mono">1.0000 RPM CCW</strong></div>
                  <div className="spec-row"><span>Shafts S / M / H</span><strong className="mono">1 / 1/60 / 1/720 RPM</strong></div>
                  <div className="spec-row"><span>Sec Pitch Radii</span><strong className="mono">{txA.ellipticalPairs.second.inputFocalRadiusMm.toFixed(2)} + {txA.ellipticalPairs.second.outputFocalRadiusMm.toFixed(2)} mm</strong></div>
                  <div className="spec-row"><span>Hour / Min Ratios</span><strong className="mono">{txA.clock.hour.speedRatio.toFixed(3)}× / {txA.clock.minute.speedRatio.toFixed(3)}×</strong></div>
                </div>
              ) : (
                <div className="spec-grid">
                  <div className="spec-row"><span>Sec Motor (Mech)</span><strong className="mono">1.0000 RPM Const</strong></div>
                  <div className="spec-row"><span>Sec Elliptical Ratio</span><strong className="mono-accent">{txB.ellipticalSecondPair.velocityRatio.toFixed(4)}×</strong></div>
                  <div className="spec-row"><span>Min Motor (3:1 Elec)</span><strong className="mono">{txB.motors.minuteMotorRpmInstant.toFixed(4)} RPM</strong></div>
                  <div className="spec-row"><span>Hour Motor (4:1 Elec)</span><strong className="mono">{txB.motors.hourMotorRpmInstant.toFixed(5)} RPM</strong></div>
                  <div className="spec-row"><span>Hybrid Sync Delta</span><strong className="text-ok mono">0.000°</strong></div>
                </div>
              )}
            </div>
          )}
        </div>

        <FloatingEngineeringToolbar canvasRef={canvasRef} />
        <SimulationDock />
      </div>
    </div>
  );
};
