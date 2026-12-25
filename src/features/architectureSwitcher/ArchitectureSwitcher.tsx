import React, { useState } from 'react';
import { ARCHITECTURE_LIST, getArchitecture } from '../../architectures/architectureRegistry';
import { ArchitectureId } from '../../architectures/architectureTypes';
import { useArchitectureStore } from '../../stores/architectureStore';

export const ArchitectureSwitcher: React.FC = () => {
  const activeArch = useArchitectureStore((s) => s.activeArchitecture);
  const switchArchitecture = useArchitectureStore((s) => s.switchArchitecture);
  const isMorphing = useArchitectureStore((s) => s.isMorphing);
  const [hoveredArch, setHoveredArch] = useState<ArchitectureId | null>(null);

  const previewDef = hoveredArch ? getArchitecture(hoveredArch) : null;

  return (
    <div
      className="arch-switcher-wrap"
      onMouseLeave={() => setHoveredArch(null)}
    >
      <div className="arch-segmented" role="tablist" aria-label="Clock Hardware Architecture">
        {ARCHITECTURE_LIST.map((arch) => {
          const isActive = activeArch === arch.id;
          return (
            <button
              key={arch.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              className={`arch-seg-btn ${isActive ? 'active' : ''}`}
              onClick={() => switchArchitecture(arch.id)}
              onMouseEnter={() => setHoveredArch(arch.id)}
            >
              <span className="arch-seg-short">{arch.shortLabel}</span>
              <span className="arch-seg-code">{arch.code}</span>
            </button>
          );
        })}
      </div>

      {isMorphing && (
        <span className="morph-badge" title="Transmission Evolution transition active">
          EVOLVING
        </span>
      )}

      {previewDef && (
        <div className="arch-hover-card">
          <div className="arch-hover-head">
            <span className="mono-accent">{previewDef.code}</span>
            <span className="mono-dim">{previewDef.shortLabel}</span>
          </div>
          <div className="arch-hover-title">{previewDef.name}</div>
          <div className="arch-hover-tag">{previewDef.tagline}</div>
          <p className="muted-p">{previewDef.summary}</p>
          <div className="arch-hover-metrics">
            <span>Elliptical: <strong>{previewDef.ellipticalGearCount}</strong></span>
            <span>Motors: <strong>{previewDef.motorAxisCount}</strong></span>
            <span>Depth: <strong>~{previewDef.nominalDepthMm} mm</strong></span>
          </div>
        </div>
      )}
    </div>
  );
};
