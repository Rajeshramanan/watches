import React, { useState } from 'react';
import {
  MousePointer,
  Orbit,
  Move,
  Ruler,
  Scissors,
  Crosshair,
  Layers,
  Eye,
  Zap,
  Tag,
  Camera,
} from 'lucide-react';
import { useViewportStore } from '../../stores/viewportStore';
import { useAssemblyStore } from '../../stores/assemblyStore';
import { useArchitectureStore } from '../../stores/architectureStore';
import { getArchitecture } from '../../architectures/architectureRegistry';
import { BASELINE_ELLIPSE_GEAR_SPECS, CASE_SPECS } from '../../data/clockSpecifications';
import { exportViewportPng } from '../../utilities/exports';

interface FloatingEngineeringToolbarProps {
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
}

export const FloatingEngineeringToolbar: React.FC<FloatingEngineeringToolbarProps> = ({
  canvasRef,
}) => {
  const [showRefMeasure, setShowRefMeasure] = useState(false);

  const toolMode = useViewportStore((s) => s.toolMode);
  const setToolMode = useViewportStore((s) => s.setToolMode);
  const viewMode = useViewportStore((s) => s.viewMode);
  const setViewMode = useViewportStore((s) => s.setViewMode);
  const showLabels = useViewportStore((s) => s.showComponentLabels);
  const setShowLabels = useViewportStore((s) => s.setShowComponentLabels);
  const measurementPoints = useViewportStore((s) => s.measurementPoints);
  const clearMeasurementPoints = useViewportStore((s) => s.clearMeasurementPoints);

  const selectedId = useAssemblyStore((s) => s.selectedComponentId);
  const isolatedId = useAssemblyStore((s) => s.isolatedComponentId);
  const isolateComponent = useAssemblyStore((s) => s.isolateComponent);
  const explodeAmount = useAssemblyStore((s) => s.explodeAmount);
  const setExplodeAmount = useAssemblyStore((s) => s.setExplodeAmount);

  const activeArch = useArchitectureStore((s) => s.activeArchitecture);
  const archDef = getArchitecture(activeArch);

  const measuredMm =
    measurementPoints.length === 2
      ? Math.hypot(
          measurementPoints[1].positionMm[0] - measurementPoints[0].positionMm[0],
          measurementPoints[1].positionMm[1] - measurementPoints[0].positionMm[1],
          measurementPoints[1].positionMm[2] - measurementPoints[0].positionMm[2]
        )
      : null;

  return (
    <>
      <div className="floating-tool-rail" aria-label="Viewport Engineering Tools">
        <button
          type="button"
          className={`rail-btn ${toolMode === 'select' ? 'active' : ''}`}
          title="Select Component"
          onClick={() => setToolMode('select')}
        >
          <MousePointer size={14} />
        </button>
        <button
          type="button"
          className={`rail-btn ${toolMode === 'orbit' ? 'active' : ''}`}
          title="Orbit Camera"
          onClick={() => setToolMode('orbit')}
        >
          <Orbit size={14} />
        </button>
        <button
          type="button"
          className={`rail-btn ${toolMode === 'pan' ? 'active' : ''}`}
          title="Pan (Right-Drag)"
          onClick={() => setToolMode('pan')}
        >
          <Move size={14} />
        </button>

        <div className="rail-sep" />

        <button
          type="button"
          className={`rail-btn ${toolMode === 'measure' || showRefMeasure ? 'active' : ''}`}
          title="Measure (mm) & Reference Dimensions"
          onClick={() => {
            setToolMode(toolMode === 'measure' ? 'orbit' : 'measure');
            setShowRefMeasure((v) => !v);
          }}
        >
          <Ruler size={14} />
        </button>
        <button
          type="button"
          className={`rail-btn ${viewMode === 'crossSection' ? 'active' : ''}`}
          title="Cross-Section Cut"
          onClick={() => setViewMode(viewMode === 'crossSection' ? 'cinematic' : 'crossSection')}
        >
          <Scissors size={14} />
        </button>
        <button
          type="button"
          className={`rail-btn ${isolatedId ? 'active' : ''}`}
          title="Isolate Selected Component"
          onClick={() => {
            if (isolatedId) isolateComponent(null);
            else if (selectedId) isolateComponent(selectedId);
          }}
        >
          <Crosshair size={14} />
        </button>
        <button
          type="button"
          className={`rail-btn ${explodeAmount > 0.05 ? 'active' : ''}`}
          title="Toggle Exploded Assembly"
          onClick={() => setExplodeAmount(explodeAmount > 0.2 ? 0 : 0.75)}
        >
          <Layers size={14} />
        </button>
        <button
          type="button"
          className={`rail-btn ${viewMode === 'xray' ? 'active' : ''}`}
          title="Toggle X-Ray Transparency"
          onClick={() => setViewMode(viewMode === 'xray' ? 'cinematic' : 'xray')}
        >
          <Eye size={14} />
        </button>
        <button
          type="button"
          className={`rail-btn ${viewMode === 'powerflow' ? 'active' : ''}`}
          title="Power Flow Visualization"
          onClick={() => setViewMode(viewMode === 'powerflow' ? 'cinematic' : 'powerflow')}
        >
          <Zap size={14} />
        </button>
        <button
          type="button"
          className={`rail-btn ${showLabels ? 'active' : ''}`}
          title="Component 3D Labels"
          onClick={() => setShowLabels(!showLabels)}
        >
          <Tag size={14} />
        </button>

        <div className="rail-sep" />

        <button
          type="button"
          className="rail-btn"
          title="Capture PNG Screenshot"
          onClick={() => exportViewportPng(canvasRef.current, `${archDef.code}-viewport.png`)}
        >
          <Camera size={14} />
        </button>
      </div>

      {(toolMode === 'measure' || showRefMeasure) && (
        <div className="measure-ref-popover">
          <div className="spec-row">
            <span className="mono-label">CANONICAL REFERENCES ({archDef.code})</span>
            <button type="button" className="mini-btn" onClick={() => setShowRefMeasure(false)}>
              ×
            </button>
          </div>
          <div className="spec-grid" style={{ marginTop: 6 }}>
            <div className="spec-row"><span>Dial / Outer Case</span><strong className="mono">{CASE_SPECS.dialDiameterMm} / {CASE_SPECS.outerCaseDiameterMm} mm</strong></div>
            <div className="spec-row"><span>Elliptical Shaft CD</span><strong className="mono">{`${BASELINE_ELLIPSE_GEAR_SPECS.refCentreDistanceMm.toFixed(3)} mm`}</strong></div>
            <div className="spec-row"><span>Coaxial Shaft ODs</span><strong className="mono">3.0 / 6.0 / 10.0 mm</strong></div>
            <div className="spec-row"><span>Case Target Depth</span><strong className="mono">~{archDef.nominalDepthMm} mm</strong></div>
            <div className="spec-row"><span>Hand Z-Clearance</span><strong className="mono">1.8 mm axial</strong></div>
          </div>
          <div className="mono-label" style={{ marginTop: 8 }}>
            {measurementPoints.length === 0
              ? 'Click two 3D points to measure distance'
              : measurementPoints.length === 1
                ? `Point A: ${measurementPoints[0].label}`
                : `Point-to-Point Δ = ${measuredMm?.toFixed(2)} mm`}
          </div>
          {measurementPoints.length > 0 && (
            <button type="button" className="mini-btn" style={{ marginTop: 4 }} onClick={clearMeasurementPoints}>
              Clear Points
            </button>
          )}
        </div>
      )}
    </>
  );
};
