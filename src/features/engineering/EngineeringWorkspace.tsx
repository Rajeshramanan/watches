import React from 'react';
import { useViewportStore, EngineeringSubTab } from '../../stores/viewportStore';
import { useArchitectureStore } from '../../stores/architectureStore';
import { getArchitecture } from '../../architectures/architectureRegistry';
import { ElectronicsMotorLab } from '../electronics/ElectronicsMotorLab';
import { CoaxialShaftLab } from '../shaftLaboratory/CoaxialShaftLab';
import { ValidationDashboard } from '../validation/ValidationDashboard';
import { DocumentationReference } from '../validation/DocumentationReference';
import { useAssemblyStore } from '../../stores/assemblyStore';

export const EngineeringWorkspace: React.FC = () => {
  const engineeringTab = useViewportStore((s) => s.engineeringTab);
  const setEngineeringTab = useViewportStore((s) => s.setEngineeringTab);
  const setActiveSection = useViewportStore((s) => s.setActiveSection);
  const setViewMode = useViewportStore((s) => s.setViewMode);
  const setClipValue = useViewportStore((s) => s.setClipValue);
  const clipZMm = useViewportStore((s) => s.clipZMm);

  const activeArch = useArchitectureStore((s) => s.activeArchitecture);
  const archDef = getArchitecture(activeArch);
  const setHighlightedStackupId = useAssemblyStore((s) => s.setHighlightedStackupId);

  return (
    <div className="workspace-tabbed-shell">
      <div className="subnav-bar">
        {(
          [
            ['transmission', 'Transmission & Homing'],
            ['electronics', 'Electronics & Firmware'],
            ['shafts', 'Coaxial Shafts & Bearings'],
            ['crossSection', 'Axial Z-Stack & Tolerances'],
            ['validation', 'Validation Log'],
            ['documentation', 'Technical Docs'],
          ] as Array<[EngineeringSubTab, string]>
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            className={`subnav-btn ${engineeringTab === id ? 'active' : ''}`}
            onClick={() => setEngineeringTab(id)}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="subnav-body">
        {(engineeringTab === 'transmission' || engineeringTab === 'electronics') && (
          <ElectronicsMotorLab />
        )}
        {engineeringTab === 'shafts' && <CoaxialShaftLab />}
        {engineeringTab === 'crossSection' && (
          <div className="archive-shell">
            <div className="archive-header">
              <div>
                <div className="mono-label">{archDef.code} · {archDef.shortLabel}</div>
                <h2 className="panel-title">Axial Z-Height Stack-Up (~{archDef.nominalDepthMm} mm)</h2>
                <p className="muted-p">{archDef.depthTargetNote}</p>
              </div>
              <button
                type="button"
                className="eng-btn accent"
                onClick={() => {
                  setViewMode('crossSection');
                  setActiveSection('assembly');
                }}
              >
                Open Interactive 3D Section Cut (Z = {clipZMm.toFixed(1)} mm)
              </button>
            </div>
            <table className="eng-table">
              <thead>
                <tr>
                  <th>Layer</th>
                  <th>Start Z (mm)</th>
                  <th>End Z (mm)</th>
                  <th>Thickness</th>
                  <th>Engineering Notes</th>
                </tr>
              </thead>
              <tbody>
                {archDef.stackup.map((layer) => (
                  <tr
                    key={layer.id}
                    className="clickable-row"
                    onClick={() => {
                      setHighlightedStackupId(layer.id);
                      const shift = activeArch === 'B' ? 60 : 0;
                      setClipValue('z', layer.endZMm + shift + 0.5);
                      setViewMode('crossSection');
                      setActiveSection('assembly');
                    }}
                  >
                    <td>{layer.name}</td>
                    <td className="mono">{layer.startZMm}</td>
                    <td className="mono">{layer.endZMm}</td>
                    <td className="mono">{layer.thicknessMm} mm</td>
                    <td className="muted-p">{layer.notes}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {engineeringTab === 'validation' && <ValidationDashboard />}
        {engineeringTab === 'documentation' && <DocumentationReference />}
      </div>
    </div>
  );
};
