import React, { useRef, useState } from 'react';
import * as THREE from 'three';
import {
  Download,
  Heart,
  PanelLeftClose,
  PanelRightClose,
  Columns,
} from 'lucide-react';
import { getArchitecture } from '../../architectures/architectureRegistry';
import { ClockViewport } from '../../scenes/ClockViewport';
import { useViewportStore } from '../../stores/viewportStore';
import { useSimulationStore } from '../../stores/simulationStore';
import { useSettingsStore } from '../../stores/settingsStore';
import { useAssemblyStore, PowerFlowPath } from '../../stores/assemblyStore';
import { useArchitectureStore, HybridDialMode } from '../../stores/architectureStore';
import { ComponentExplorer } from './ComponentExplorer';
import { ComponentInspector } from './ComponentInspector';
import { FloatingEngineeringToolbar } from '../engineeringViewport/FloatingEngineeringToolbar';
import { SimulationDock } from '../engineeringViewport/SimulationDock';
import { MechanicalHeartPanel } from '../mechanicalHeart/MechanicalHeartPanel';
import {
  exportAssemblyJson,
  exportDialMarkersCsv,
  exportSceneGlb,
  exportViewportPng,
  exportWarpedDialSvgFile,
} from '../../utilities/exports';

export const EngineeringLabWorkspace: React.FC = () => {
  const isCompactScreen = typeof window !== 'undefined' && window.innerWidth <= 900;
  const [showLeft, setShowLeft] = useState(!isCompactScreen);
  const [showRight, setShowRight] = useState(!isCompactScreen);
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [showDialDesigner, setShowDialDesigner] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const exportGroupRef = useRef<THREE.Group | null>(null);

  const activeArch = useArchitectureStore((s) => s.activeArchitecture);
  const archDef = getArchitecture(activeArch);
  const hybridDialMode = useArchitectureStore((s) => s.hybridDialMode);
  const setHybridDialMode = useArchitectureStore((s) => s.setHybridDialMode);
  const mechanicalHeartMode = useArchitectureStore((s) => s.mechanicalHeartMode);
  const setMechanicalHeartMode = useArchitectureStore((s) => s.setMechanicalHeartMode);

  const viewMode = useViewportStore((s) => s.viewMode);
  const xrayOpacity = useViewportStore((s) => s.xrayOpacity);
  const setXrayOpacity = useViewportStore((s) => s.setXrayOpacity);
  const projection = useViewportStore((s) => s.cameraProjection);
  const setCameraProjection = useViewportStore((s) => s.setCameraProjection);
  const setComparisonMode = useViewportStore((s) => s.setComparisonMode);

  const powerFlowPath = useAssemblyStore((s) => s.powerFlowPath);
  const setPowerFlowPath = useAssemblyStore((s) => s.setPowerFlowPath);

  const eccentricity = useSimulationStore((s) => s.eccentricity);
  const finishVariant = useSettingsStore((s) => s.finishVariant);
  const toggleFinishVariant = useSettingsStore((s) => s.toggleFinishVariant);
  const gearMaterial = useSettingsStore((s) => s.gearMaterial);
  const setGearMaterial = useSettingsStore((s) => s.setGearMaterial);

  return (
    <div className="lab-shell">
      {/* COMPACT ASSEMBLY SUB-TOOLBAR */}
      <div className="lab-topbar">
        <div className="topbar-left">
          <button
            type="button"
            className="icon-btn"
            onClick={() => setShowLeft((v) => !v)}
            title="Toggle Component Explorer"
          >
            <PanelLeftClose size={14} />
          </button>
          <span className="mono-badge">{archDef.code}</span>
          <span className="topbar-name">{archDef.name.toUpperCase()}</span>
        </div>

        <div className="topbar-center">
          <button
            type="button"
            className="mini-btn"
            onClick={() =>
              setCameraProjection(projection === 'perspective' ? 'orthographic' : 'perspective')
            }
          >
            {projection === 'perspective' ? 'PERSP' : 'ORTHO'}
          </button>

          <select
            value={gearMaterial}
            onChange={(e) => setGearMaterial(e.target.value as typeof gearMaterial)}
            className="eng-select"
            aria-label="Internal gear finish"
          >
            <option value="graphite">Gears: Graphite</option>
            <option value="ivory">Gears: Ivory</option>
            <option value="bronze">Gears: Bronze</option>
            <option value="translucent">Gears: Translucent</option>
            <option value="blueprint">Gears: Wireframe</option>
          </select>

          <button
            type="button"
            className={`mini-btn ${finishVariant === 'gold' ? 'gold-active' : ''}`}
            onClick={toggleFinishVariant}
          >
            {finishVariant === 'stealth' ? 'Finish: Stealth' : 'Finish: Gold'}
          </button>

          {activeArch === 'B' && (
            <>
              <select
                value={hybridDialMode}
                onChange={(e) => setHybridDialMode(e.target.value as HybridDialMode)}
                className="eng-select"
                aria-label="TD-02 Dial Mode"
              >
                <option value="open-heart">Dial: Open-Heart</option>
                <option value="closed">Dial: Closed</option>
                <option value="skeleton">Dial: Skeleton</option>
                <option value="transparent">Dial: Transparent</option>
              </select>
              <button
                type="button"
                className={`mini-btn ${showDialDesigner || mechanicalHeartMode ? 'accent' : ''}`}
                onClick={() => {
                  const next = !showDialDesigner;
                  setShowDialDesigner(next);
                  setMechanicalHeartMode(next);
                }}
              >
                <Heart size={12} /> Dial Designer
              </button>
            </>
          )}
        </div>

        <div className="topbar-right">
          <button
            type="button"
            className="mini-btn"
            onClick={() => setComparisonMode(true)}
          >
            <Columns size={12} /> Compare
          </button>

          <div className="export-dropdown-wrap">
            <button
              type="button"
              className="icon-btn"
              title="Export Assets"
              onClick={() => setShowExportMenu((v) => !v)}
            >
              <Download size={14} />
            </button>
            {showExportMenu && (
              <div className="export-popover" onMouseLeave={() => setShowExportMenu(false)}>
                <div className="mono-label">VISUALIZATION ASSETS</div>
                <button type="button" onClick={() => exportViewportPng(canvasRef.current, `${archDef.code}-viewport.png`)}>
                  PNG Viewport Screenshot
                </button>
                <button type="button" onClick={() => exportSceneGlb(exportGroupRef.current)}>
                  GLB 3D Assembly Scene
                </button>
                <div className="mono-label">PRELIMINARY GEOMETRY & DATA</div>
                <button type="button" onClick={() => exportWarpedDialSvgFile(eccentricity)}>
                  SVG Warped Dial ({eccentricity.toFixed(2)}, 250 mm)
                </button>
                <button type="button" onClick={() => exportDialMarkersCsv(eccentricity)}>
                  CSV Dial Marker Angles
                </button>
                <button type="button" onClick={() => exportAssemblyJson(eccentricity)}>
                  JSON Assembly Configuration
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            className="icon-btn"
            onClick={() => setShowRight((v) => !v)}
            title="Toggle Inspector"
          >
            <PanelRightClose size={14} />
          </button>
        </div>
      </div>

      {/* MAIN WORKSPACE BODY */}
      <div className="lab-main">
        {showLeft && <ComponentExplorer />}

        <div className="lab-viewport">
          <ClockViewport
            onCanvasReady={(c) => {
              canvasRef.current = c;
            }}
            exportGroupRef={exportGroupRef}
          />

          <FloatingEngineeringToolbar canvasRef={canvasRef} />
          <SimulationDock />

          {showDialDesigner && activeArch === 'B' && (
            <div className="floating-mh-drawer lab-drawer">
              <MechanicalHeartPanel
                onClose={() => {
                  setShowDialDesigner(false);
                  setMechanicalHeartMode(false);
                }}
              />
            </div>
          )}

          {viewMode === 'xray' && (
            <div className="viewport-subhud">
              <span className="mono-label">SHELL OPACITY</span>
              <input
                type="range"
                min={0.05}
                max={0.85}
                step={0.05}
                value={xrayOpacity}
                onChange={(e) => setXrayOpacity(Number(e.target.value))}
              />
              <span className="mono">{Math.round(xrayOpacity * 100)}%</span>
            </div>
          )}

          {viewMode === 'powerflow' && (
            <div className="viewport-subhud">
              <span className="mono-label">POWER PATH</span>
              {(['all', 'second', 'minute', 'hour'] as PowerFlowPath[]).map((path) => (
                <button
                  key={path}
                  type="button"
                  className={`mini-btn ${powerFlowPath === path ? 'active' : ''}`}
                  onClick={() => setPowerFlowPath(path)}
                >
                  {path.toUpperCase()}
                </button>
              ))}
            </div>
          )}

          <div className="viewport-scale-note">
            <span>{archDef.code} · {archDef.shortLabel} · EST. DEPTH ~{archDef.nominalDepthMm} MM · e={eccentricity.toFixed(2)}</span>
          </div>
        </div>

        {showRight && <ComponentInspector />}
      </div>
    </div>
  );
};
