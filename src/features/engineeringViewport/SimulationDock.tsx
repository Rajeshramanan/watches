import React, { useState } from 'react';
import { Play, Pause, RotateCcw, Clock, Layers } from 'lucide-react';
import { RenderViewMode, SIMULATION_SPEED_PRESETS } from '../../data/clockSpecifications';
import { formatClockTime } from '../../simulation/clockMath';
import { useSimulationStore } from '../../stores/simulationStore';
import { useAssemblyStore } from '../../stores/assemblyStore';
import { useViewportStore, CameraPreset } from '../../stores/viewportStore';

const VIEW_MODES: Array<{ id: RenderViewMode; label: string }> = [
  { id: 'cinematic', label: 'Industrial' },
  { id: 'blueprint', label: 'Blueprint' },
  { id: 'xray', label: 'X-Ray' },
  { id: 'wireframe', label: 'Wireframe' },
  { id: 'clay', label: 'Clay' },
  { id: 'powerflow', label: 'Power Flow' },
  { id: 'crossSection', label: 'Section' },
  { id: 'manufacturing', label: 'Print' },
  { id: 'isolated', label: 'Isolated' },
  { id: 'ghost', label: 'Ghost' },
];

const CAM_PRESETS: Array<{ id: CameraPreset; label: string }> = [
  { id: 'front', label: 'Front' },
  { id: 'iso', label: 'Iso' },
  { id: 'side', label: 'Side' },
  { id: 'rear', label: 'Rear' },
];

export const SimulationDock: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const [expandedTimeline, setExpandedTimeline] = useState(false);

  const isPlaying = useSimulationStore((s) => s.isPlaying);
  const speedMultiplier = useSimulationStore((s) => s.speedMultiplier);
  const realTimeSync = useSimulationStore((s) => s.realTimeSync);
  const uiSimSec = useSimulationStore((s) => s.uiSimulationSeconds);
  const togglePlay = useSimulationStore((s) => s.togglePlay);
  const setSpeedMultiplier = useSimulationStore((s) => s.setSpeedMultiplier);
  const setRealTimeSync = useSimulationStore((s) => s.setRealTimeSync);
  const setSimulationSeconds = useSimulationStore((s) => s.setSimulationSeconds);
  const restartToNoon = useSimulationStore((s) => s.restartToNoon);

  const explodeAmount = useAssemblyStore((s) => s.explodeAmount);
  const setExplodeAmount = useAssemblyStore((s) => s.setExplodeAmount);

  const viewMode = useViewportStore((s) => s.viewMode);
  const setViewMode = useViewportStore((s) => s.setViewMode);
  const triggerCameraPreset = useViewportStore((s) => s.triggerCameraPreset);

  const scrubbed = ((uiSimSec % 43200) + 43200) % 43200;

  return (
    <div className="floating-sim-dock" aria-label="Simulation Dock">
      {expandedTimeline && (
        <div className="dock-timeline-row">
          <span className="mono-label">12H SCRUB</span>
          <input
            type="range"
            min={0}
            max={43200}
            step={1}
            value={scrubbed}
            onChange={(e) => setSimulationSeconds(Number(e.target.value))}
            className="timeline-slider"
          />
          <div className="speed-pills">
            {SIMULATION_SPEED_PRESETS.map((spd) => (
              <button
                key={spd}
                type="button"
                className={`speed-pill ${speedMultiplier === spd ? 'active' : ''}`}
                onClick={() => setSpeedMultiplier(spd)}
              >
                {spd}×
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="dock-main-row">
        <div className="dock-cluster">
          <button type="button" className="ctrl-btn primary" onClick={togglePlay} title="Play/Pause (Space)">
            {isPlaying ? <Pause size={13} /> : <Play size={13} />}
          </button>
          <button type="button" className="ctrl-btn" onClick={restartToNoon} title="Reset to 12:00">
            <RotateCcw size={13} />
          </button>
          <button
            type="button"
            className={`ctrl-btn ${realTimeSync ? 'active' : ''}`}
            onClick={() => setRealTimeSync(true)}
            title="Live Local Time"
          >
            <Clock size={12} /> LIVE
          </button>
          <span className="mono-time">{formatClockTime(uiSimSec, true)}</span>
          <button
            type="button"
            className={`mini-btn ${expandedTimeline ? 'active' : ''}`}
            onClick={() => setExpandedTimeline((v) => !v)}
            title="Expand Timeline & Speeds"
          >
            {speedMultiplier}×
          </button>
        </div>

        {!compact && (
          <div className="dock-cluster">
            {CAM_PRESETS.map((c) => (
              <button
                key={c.id}
                type="button"
                className="mini-btn"
                onClick={() => triggerCameraPreset(c.id)}
              >
                {c.label}
              </button>
            ))}
            <select
              value={viewMode}
              onChange={(e) => setViewMode(e.target.value as RenderViewMode)}
              className="eng-select"
              aria-label="Rendering view mode"
            >
              {VIEW_MODES.map((m) => (
                <option key={m.id} value={m.id}>{m.label}</option>
              ))}
            </select>
          </div>
        )}

        <div className="dock-cluster explode-cluster">
          <Layers size={12} className="accent-icon" />
          <span className="mono-dim">{Math.round(explodeAmount * 100)}%</span>
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={explodeAmount}
            onChange={(e) => setExplodeAmount(Number(e.target.value))}
            className="explode-slider-sm"
            aria-label="Explode assembly"
          />
        </div>
      </div>
    </div>
  );
};
