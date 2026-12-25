import React, { useEffect, useRef } from 'react';
import { Sliders, Maximize2, HelpCircle, X, Columns } from 'lucide-react';
import { SIMULATION_SPEED_PRESETS } from './data/clockSpecifications';
import { getArchitecture } from './architectures/architectureRegistry';
import { formatClockTime } from './simulation/clockMath';
import { useViewportStore, MainNavSection } from './stores/viewportStore';
import { useSimulationStore } from './stores/simulationStore';
import { useAssemblyStore } from './stores/assemblyStore';
import { useSettingsStore, QualityPreset } from './stores/settingsStore';
import { useArchitectureStore } from './stores/architectureStore';
import { ArchitectureSwitcher } from './features/architectureSwitcher/ArchitectureSwitcher';
import { OverviewWorkspace } from './features/overview/OverviewWorkspace';
import { EngineeringLabWorkspace } from './features/engineeringLab/EngineeringLabWorkspace';
import { DynamicsWorkspace } from './features/dynamics/DynamicsWorkspace';
import { EngineeringWorkspace } from './features/engineering/EngineeringWorkspace';
import { ManufacturingWorkspace } from './features/manufacturing/ManufacturingWorkspace';
import { ComparisonModeWorkspace } from './features/comparisonMode/ComparisonModeWorkspace';
import { CinematicExperience } from './features/cinematicExperience/CinematicExperience';

const NAV_ITEMS: Array<{ id: MainNavSection; label: string }> = [
  { id: 'overview', label: 'Overview' },
  { id: 'assembly', label: 'Assembly' },
  { id: 'dynamics', label: 'Dynamics' },
  { id: 'engineering', label: 'Engineering' },
  { id: 'manufacturing', label: 'Manufacturing' },
];

export const App: React.FC = () => {
  const appRef = useRef<HTMLDivElement>(null);

  const activeSection = useViewportStore((s) => s.activeSection);
  const setActiveSection = useViewportStore((s) => s.setActiveSection);
  const comparisonMode = useViewportStore((s) => s.comparisonMode);
  const setComparisonMode = useViewportStore((s) => s.setComparisonMode);
  const cinematicTourOpen = useViewportStore((s) => s.cinematicTourOpen);
  const setCinematicTourOpen = useViewportStore((s) => s.setCinematicTourOpen);
  const viewMode = useViewportStore((s) => s.viewMode);
  const setViewMode = useViewportStore((s) => s.setViewMode);
  const triggerCameraPreset = useViewportStore((s) => s.triggerCameraPreset);
  const heartbeatEnabled = useViewportStore((s) => s.heartbeatEnabled);
  const setHeartbeatEnabled = useViewportStore((s) => s.setHeartbeatEnabled);

  const activeArch = useArchitectureStore((s) => s.activeArchitecture);
  const morphEnabled = useArchitectureStore((s) => s.morphEnabled);
  const setMorphEnabled = useArchitectureStore((s) => s.setMorphEnabled);
  const archDef = getArchitecture(activeArch);

  const uiSimSec = useSimulationStore((s) => s.uiSimulationSeconds);
  const isPlaying = useSimulationStore((s) => s.isPlaying);
  const realTimeSync = useSimulationStore((s) => s.realTimeSync);
  const togglePlay = useSimulationStore((s) => s.togglePlay);
  const stepSeconds = useSimulationStore((s) => s.stepSeconds);
  const speedMultiplier = useSimulationStore((s) => s.speedMultiplier);
  const setSpeedMultiplier = useSimulationStore((s) => s.setSpeedMultiplier);

  const explodeAmount = useAssemblyStore((s) => s.explodeAmount);
  const setExplodeAmount = useAssemblyStore((s) => s.setExplodeAmount);
  const selectComponent = useAssemblyStore((s) => s.selectComponent);

  const showShortcutHelp = useSettingsStore((s) => s.showShortcutHelp);
  const setShowShortcutHelp = useSettingsStore((s) => s.setShowShortcutHelp);
  const showSettingsModal = useSettingsStore((s) => s.showSettingsModal);
  const setShowSettingsModal = useSettingsStore((s) => s.setShowSettingsModal);
  const quality = useSettingsStore((s) => s.quality);
  const setQuality = useSettingsStore((s) => s.setQuality);
  const reducedMotion = useSettingsStore((s) => s.reducedMotion);
  const setReducedMotion = useSettingsStore((s) => s.setReducedMotion);
  const finishVariant = useSettingsStore((s) => s.finishVariant);
  const setFinishVariant = useSettingsStore((s) => s.setFinishVariant);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toUpperCase();
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) {
        return;
      }

      if (e.code === 'Space') {
        e.preventDefault();
        togglePlay();
      } else if (e.key === 'f' || e.key === 'F') {
        triggerCameraPreset('front');
      } else if (e.key === 'b' || e.key === 'B') {
        triggerCameraPreset('rear');
      } else if (e.key === 'i' || e.key === 'I') {
        triggerCameraPreset('iso');
      } else if (e.key === 'r' || e.key === 'R') {
        triggerCameraPreset('reset');
      } else if (e.key === 'e' || e.key === 'E') {
        setExplodeAmount(explodeAmount > 0.2 ? 0 : 0.75);
      } else if (e.key === 'x' || e.key === 'X') {
        setViewMode(viewMode === 'xray' ? 'cinematic' : 'xray');
      } else if (e.key === 'w' || e.key === 'W') {
        setViewMode(viewMode === 'wireframe' ? 'cinematic' : 'wireframe');
      } else if (e.key === 'Escape') {
        selectComponent(null);
        setShowShortcutHelp(false);
        setShowSettingsModal(false);
        setCinematicTourOpen(false);
      } else if (e.key === 'ArrowLeft') {
        stepSeconds(-1);
      } else if (e.key === 'ArrowRight') {
        stepSeconds(1);
      } else if (e.key === '+' || e.key === '=') {
        const idx = SIMULATION_SPEED_PRESETS.indexOf(
          speedMultiplier as (typeof SIMULATION_SPEED_PRESETS)[number]
        );
        const nextIdx = Math.min(SIMULATION_SPEED_PRESETS.length - 1, idx === -1 ? 4 : idx + 1);
        setSpeedMultiplier(SIMULATION_SPEED_PRESETS[nextIdx]);
      } else if (e.key === '-') {
        const idx = SIMULATION_SPEED_PRESETS.indexOf(
          speedMultiplier as (typeof SIMULATION_SPEED_PRESETS)[number]
        );
        const prevIdx = Math.max(0, idx === -1 ? 2 : idx - 1);
        setSpeedMultiplier(SIMULATION_SPEED_PRESETS[prevIdx]);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    explodeAmount,
    selectComponent,
    setCinematicTourOpen,
    setExplodeAmount,
    setShowSettingsModal,
    setShowShortcutHelp,
    setSpeedMultiplier,
    setViewMode,
    speedMultiplier,
    stepSeconds,
    togglePlay,
    triggerCameraPreset,
    viewMode,
  ]);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      appRef.current?.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  return (
    <div ref={appRef} className="app-root">
      <header className="global-nav">
        {/* TOP-LEFT: TIME / DILATION + PERSISTENT ARCHITECTURE SWITCHER */}
        <div className="nav-left-cluster">
          <button
            type="button"
            className="brand-cluster"
            onClick={() => {
              setComparisonMode(false);
              setActiveSection('overview');
            }}
          >
            <span className="brand-title">TIME / DILATION</span>
            <span className="brand-code">{archDef.code}</span>
          </button>
          <ArchitectureSwitcher />
        </div>

        {/* TOP-CENTRE: MINIMAL NAVIGATION */}
        <nav className="nav-tabs" aria-label="Primary Engineering Navigation">
          {NAV_ITEMS.map((item) => {
            const isActive = !comparisonMode && activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                className={`nav-tab ${isActive ? 'active' : ''}`}
                onClick={() => setActiveSection(item.id)}
              >
                {item.label}
              </button>
            );
          })}
          <button
            type="button"
            className={`nav-tab ${comparisonMode ? 'active' : ''}`}
            onClick={() => setComparisonMode(!comparisonMode)}
          >
            <Columns size={12} style={{ marginRight: 4, verticalAlign: '-1px' }} />
            Compare
          </button>
        </nav>

        {/* TOP-RIGHT: LIVE STATUS, SETTINGS, FULLSCREEN, HELP */}
        <div className="nav-right-meta">
          <div className="nav-status-pill" title="Canonical Simulation Clock">
            <span className={`status-dot ${isPlaying ? 'live' : 'paused'}`} />
            <span className="mono-dim">{realTimeSync ? 'LIVE' : `${speedMultiplier}×`}</span>
            <span className="mono-time">{formatClockTime(uiSimSec, false)}</span>
          </div>
          <button
            type="button"
            className="icon-btn"
            title="Platform Settings"
            onClick={() => setShowSettingsModal(true)}
          >
            <Sliders size={13} />
          </button>
          <button
            type="button"
            className="icon-btn"
            title="Fullscreen"
            onClick={toggleFullscreen}
          >
            <Maximize2 size={13} />
          </button>
          <button
            type="button"
            className="icon-btn"
            title="Keyboard Shortcuts"
            onClick={() => setShowShortcutHelp(true)}
          >
            <HelpCircle size={13} />
          </button>
        </div>
      </header>

      <main className="app-workspace-host">
        {comparisonMode ? (
          <ComparisonModeWorkspace />
        ) : (
          <>
            {activeSection === 'overview' && <OverviewWorkspace />}
            {activeSection === 'assembly' && <EngineeringLabWorkspace />}
            {activeSection === 'dynamics' && <DynamicsWorkspace />}
            {activeSection === 'engineering' && <EngineeringWorkspace />}
            {activeSection === 'manufacturing' && <ManufacturingWorkspace />}
          </>
        )}
      </main>

      {/* OPTIONAL GUIDED CINEMATIC TOUR OVERLAY */}
      {cinematicTourOpen && (
        <div className="tour-overlay-shell">
          <button
            type="button"
            className="tour-close-btn"
            onClick={() => setCinematicTourOpen(false)}
          >
            <X size={14} /> Exit Guided Tour
          </button>
          <CinematicExperience />
        </div>
      )}

      {/* KEYBOARD SHORTCUTS OVERLAY */}
      {showShortcutHelp && (
        <div className="modal-backdrop" onClick={() => setShowShortcutHelp(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="panel-header" style={{ padding: '0 0 10px', marginBottom: 12 }}>
              <div>
                <div className="mono-label">TD ENGINEERING LAB CONTROLS</div>
                <h3 className="panel-title">Keyboard Shortcuts</h3>
              </div>
              <button type="button" className="icon-btn" onClick={() => setShowShortcutHelp(false)}>
                <X size={14} />
              </button>
            </div>
            <div className="spec-grid">
              <div className="spec-row"><span>Play / Pause Simulation</span><strong className="mono">Space</strong></div>
              <div className="spec-row"><span>Step Backward / Forward (1s)</span><strong className="mono">← / →</strong></div>
              <div className="spec-row"><span>Increase / Decrease Speed</span><strong className="mono">+ / -</strong></div>
              <div className="spec-row"><span>Front / Rear / Isometric Camera</span><strong className="mono">F / B / I</strong></div>
              <div className="spec-row"><span>Reset Camera</span><strong className="mono">R</strong></div>
              <div className="spec-row"><span>Toggle Exploded View</span><strong className="mono">E</strong></div>
              <div className="spec-row"><span>Toggle X-Ray / Wireframe</span><strong className="mono">X / W</strong></div>
              <div className="spec-row"><span>Clear Selection / Close Overlay</span><strong className="mono">Escape</strong></div>
            </div>
          </div>
        </div>
      )}

      {/* SETTINGS MODAL */}
      {showSettingsModal && (
        <div className="modal-backdrop" onClick={() => setShowSettingsModal(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="panel-header" style={{ padding: '0 0 10px', marginBottom: 12 }}>
              <div>
                <div className="mono-label">SYSTEM PREFERENCES</div>
                <h3 className="panel-title">Simulation & Rendering Settings</h3>
              </div>
              <button type="button" className="icon-btn" onClick={() => setShowSettingsModal(false)}>
                <X size={14} />
              </button>
            </div>
            <div className="control-stack">
              <label className="form-field">
                <span>Physical Clock Finish</span>
                <select
                  value={finishVariant}
                  onChange={(e) => setFinishVariant(e.target.value as 'stealth' | 'gold')}
                  className="eng-select"
                >
                  <option value="stealth">Matte Stealth (Gunmetal + Mechanical Orange)</option>
                  <option value="gold">Classic Gold & Cream (Champagne + Terracotta)</option>
                </select>
              </label>

              <label className="form-field">
                <span>WebGL Quality</span>
                <select
                  value={quality}
                  onChange={(e) => setQuality(e.target.value as QualityPreset)}
                  className="eng-select"
                >
                  <option value="low">Performance (0.75–1× DPR)</option>
                  <option value="balanced">Balanced (1–1.5× DPR)</option>
                  <option value="high">High (1–2× DPR, soft shadows)</option>
                  <option value="cinematic">Ultra (Full shadows + floor contact)</option>
                </select>
              </label>

              <label className="check-row">
                <input
                  type="checkbox"
                  checked={morphEnabled}
                  onChange={(e) => setMorphEnabled(e.target.checked)}
                />
                <span>Transmission Evolution Morph on Architecture Switch</span>
              </label>

              <label className="check-row">
                <input
                  type="checkbox"
                  checked={heartbeatEnabled}
                  onChange={(e) => setHeartbeatEnabled(e.target.checked)}
                />
                <span>1 Hz Motor Heartbeat Indicator (Option A)</span>
              </label>

              <label className="check-row">
                <input
                  type="checkbox"
                  checked={reducedMotion}
                  onChange={(e) => setReducedMotion(e.target.checked)}
                />
                <span>Reduced Motion</span>
              </label>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
