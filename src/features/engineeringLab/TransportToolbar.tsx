import React, { useState } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  SkipBack,
  SkipForward,
  Rewind,
  Clock,
  Layers,
} from 'lucide-react';
import { SIMULATION_SPEED_PRESETS } from '../../data/clockSpecifications';
import { formatClockTime } from '../../simulation/clockMath';
import { useSimulationStore } from '../../stores/simulationStore';
import { useAssemblyStore, ExplodeSubsystem } from '../../stores/assemblyStore';

export const TransportToolbar: React.FC = () => {
  const isPlaying = useSimulationStore((s) => s.isPlaying);
  const direction = useSimulationStore((s) => s.direction);
  const speedMultiplier = useSimulationStore((s) => s.speedMultiplier);
  const realTimeSync = useSimulationStore((s) => s.realTimeSync);
  const uiSimSec = useSimulationStore((s) => s.uiSimulationSeconds);
  const togglePlay = useSimulationStore((s) => s.togglePlay);
  const setDirection = useSimulationStore((s) => s.setDirection);
  const setSpeedMultiplier = useSimulationStore((s) => s.setSpeedMultiplier);
  const setRealTimeSync = useSimulationStore((s) => s.setRealTimeSync);
  const setSimulationSeconds = useSimulationStore((s) => s.setSimulationSeconds);
  const stepSeconds = useSimulationStore((s) => s.stepSeconds);
  const restartToNoon = useSimulationStore((s) => s.restartToNoon);

  const explodeAmount = useAssemblyStore((s) => s.explodeAmount);
  const explodeSubsystem = useAssemblyStore((s) => s.explodeSubsystem);
  const setExplodeAmount = useAssemblyStore((s) => s.setExplodeAmount);
  const setExplodeSubsystem = useAssemblyStore((s) => s.setExplodeSubsystem);
  const triggerAutoExplode = useAssemblyStore((s) => s.triggerAutoExplode);

  const [manualTime, setManualTime] = useState('06:00:00');

  const applyManualTime = (e: React.FormEvent) => {
    e.preventDefault();
    const parts = manualTime.split(':').map((n) => parseInt(n, 10));
    if (parts.length >= 2 && parts.every((n) => !Number.isNaN(n))) {
      const h = (parts[0] % 12 + 12) % 12;
      const m = Math.max(0, Math.min(59, parts[1]));
      const s = Math.max(0, Math.min(59, parts[2] ?? 0));
      setSimulationSeconds(h * 3600 + m * 60 + s);
    }
  };

  const scrubbed = ((uiSimSec % 43200) + 43200) % 43200;

  return (
    <footer className="lab-transport" aria-label="Simulation Transport & Explode Controls">
      <div className="transport-row">
        <div className="transport-group">
          <button
            type="button"
            className="ctrl-btn primary"
            onClick={togglePlay}
            title="Play / Pause (Space)"
          >
            {isPlaying ? <Pause size={14} /> : <Play size={14} />}
          </button>

          <button
            type="button"
            className={`ctrl-btn ${direction === -1 ? 'warn-active' : ''}`}
            onClick={() => setDirection(direction === 1 ? -1 : 1)}
            title="Reverse simulation (visualization feature only — physical clock runs forward)"
          >
            <Rewind size={13} />
            <span>{direction === -1 ? 'REV (VIS)' : 'FWD'}</span>
          </button>

          <button
            type="button"
            className="ctrl-btn"
            onClick={() => stepSeconds(-1)}
            title="Step -1s (Left Arrow)"
          >
            <SkipBack size={13} />
          </button>
          <button
            type="button"
            className="ctrl-btn"
            onClick={() => stepSeconds(1)}
            title="Step +1s (Right Arrow)"
          >
            <SkipForward size={13} />
          </button>
          <button
            type="button"
            className="ctrl-btn"
            onClick={restartToNoon}
            title="Restart to 12:00:00"
          >
            <RotateCcw size={13} />
          </button>
          <button
            type="button"
            className={`ctrl-btn ${realTimeSync ? 'active' : ''}`}
            onClick={() => setRealTimeSync(true)}
            title="Sync to local wall-clock time"
          >
            <Clock size={13} />
            <span>REALTIME</span>
          </button>
        </div>

        {/* Speed Selector */}
        <div className="transport-group speeds">
          <span className="mono-label">SPEED</span>
          <div className="speed-pills">
            {SIMULATION_SPEED_PRESETS.map((spd) => (
              <button
                key={spd}
                type="button"
                className={`speed-pill ${speedMultiplier === spd && !realTimeSync ? 'active' : spd === 1 && realTimeSync ? 'active' : ''}`}
                onClick={() => setSpeedMultiplier(spd)}
              >
                {spd}×
              </button>
            ))}
          </div>
        </div>

        {/* Manual Time Input */}
        <form onSubmit={applyManualTime} className="transport-group manual-time">
          <span className="mono-dim">{formatClockTime(uiSimSec, true)}</span>
          <input
            type="text"
            value={manualTime}
            onChange={(e) => setManualTime(e.target.value)}
            className="eng-input time-input"
            aria-label="Set manual time HH:MM:SS"
          />
          <button type="submit" className="mini-btn">
            Set
          </button>
        </form>
      </div>

      {/* Bottom Scrubber + Exploded View Controls */}
      <div className="transport-row secondary">
        <div className="scrubber-wrap">
          <span className="mono-label">12H TIMELINE</span>
          <input
            type="range"
            min={0}
            max={43200}
            step={1}
            value={scrubbed}
            onChange={(e) => setSimulationSeconds(Number(e.target.value))}
            className="timeline-slider"
            aria-label="12-hour timeline scrubber"
          />
        </div>

        <div className="explode-wrap">
          <Layers size={13} className="accent-icon" />
          <span className="mono-label">EXPLODE {Math.round(explodeAmount * 100)}%</span>
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={explodeAmount}
            onChange={(e) => setExplodeAmount(Number(e.target.value))}
            className="explode-slider"
            aria-label="Exploded view percentage"
          />
          <select
            value={explodeSubsystem}
            onChange={(e) => setExplodeSubsystem(e.target.value as ExplodeSubsystem)}
            className="eng-select"
            aria-label="Subsystem explode target"
          >
            <option value="all">All Subsystems</option>
            <option value="front-case">Case & Cover</option>
            <option value="hands">Hand Stack</option>
            <option value="dial">Dial Assembly</option>
            <option value="elliptical">Elliptical Planes</option>
            <option value="round-reduction">Round Reduction</option>
            <option value="motor-drive">Motor & Electronics</option>
          </select>
          <button
            type="button"
            className="mini-btn"
            onClick={() => triggerAutoExplode(explodeAmount > 0.5 ? 'collapsing' : 'expanding')}
          >
            {explodeAmount > 0.5 ? 'Assemble' : 'Auto Explode'}
          </button>
        </div>
      </div>

      {explodeAmount > 0.02 && (
        <div className="explode-disclaimer">
          EXPLODED KINEMATIC VISUALIZATION — gears remain synchronized analytically while axially separated; not a physically meshing configuration.
        </div>
      )}
    </footer>
  );
};
