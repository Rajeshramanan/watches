import React, { useEffect, useState } from 'react';
import { Printer, AlertTriangle, CheckCircle2, Download } from 'lucide-react';
import { getArchitecture } from '../../architectures/architectureRegistry';
import { useArchitectureStore } from '../../stores/architectureStore';
import { useViewportStore, ManufacturingSubTab } from '../../stores/viewportStore';
import { useSimulationStore } from '../../stores/simulationStore';
import { TestRigWorkspace } from '../testRig/TestRigWorkspace';
import {
  exportAssemblyJson,
  exportBomCsv,
  exportDialMarkersCsv,
  exportWarpedDialSvgFile,
} from '../../utilities/exports';

const PrintBedPlanner: React.FC = () => {
  const activeArch = useArchitectureStore((s) => s.activeArchitecture);
  const archDef = getArchitecture(activeArch);
  const parts = archDef.printableParts;

  const [bedSize, setBedSize] = useState<220 | 256>(220);
  const [selectedPartId, setSelectedPartId] = useState<string>(parts[0].id);
  const [brimEnabled, setBrimEnabled] = useState(true);
  const [orientation, setOrientation] = useState<'print' | 'assembled'>('print');

  useEffect(() => {
    setSelectedPartId(parts[0].id);
  }, [activeArch, parts]);

  const part = parts.find((p) => p.id === selectedPartId) ?? parts[0];
  const brimMargin = brimEnabled ? 8 : 0;
  const effW = part.bboxMm[0] + brimMargin;
  const effH = part.bboxMm[1] + brimMargin;
  const fits = effW <= bedSize && effH <= bedSize;

  const densityGPerCm3 = part.material === 'PLA+' ? 1.24 : 1.27;
  const estMassG = part.estVolumeCm3 * densityGPerCm3;

  return (
    <div className="sublab-layout">
      <aside className="sublab-sidebar">
        <div className="panel-header">
          <div>
            <div className="mono-label">{archDef.code} · {archDef.shortLabel}</div>
            <h2 className="panel-title">FDM Print Bed Planner</h2>
          </div>
          <Printer size={15} className="accent-icon" />
        </div>

        <div className="btn-group" style={{ marginBottom: 10 }}>
          <button type="button" className={`eng-btn ${bedSize === 220 ? 'active' : ''}`} onClick={() => setBedSize(220)}>
            220 × 220 mm Bed
          </button>
          <button type="button" className={`eng-btn ${bedSize === 256 ? 'active' : ''}`} onClick={() => setBedSize(256)}>
            256 × 256 mm Bed
          </button>
        </div>

        <div className="btn-group" style={{ marginBottom: 10 }}>
          <button type="button" className={`mini-btn ${orientation === 'print' ? 'active' : ''}`} onClick={() => setOrientation('print')}>
            Print-Oriented
          </button>
          <button type="button" className={`mini-btn ${orientation === 'assembled' ? 'active' : ''}`} onClick={() => setOrientation('assembled')}>
            Assembled Reference
          </button>
        </div>

        <label className="check-row" style={{ marginBottom: 10 }}>
          <input type="checkbox" checked={brimEnabled} onChange={(e) => setBrimEnabled(e.target.checked)} />
          <span>4 mm Brim Clearance (+8 mm)</span>
        </label>

        <div className="part-list-scroll">
          {parts.map((p) => {
            const pFits = p.bboxMm[0] + brimMargin <= bedSize && p.bboxMm[1] + brimMargin <= bedSize;
            return (
              <button
                key={p.id}
                type="button"
                className={`stackup-row ${part.id === p.id ? 'active' : ''}`}
                onClick={() => setSelectedPartId(p.id)}
              >
                <span>{p.name}</span>
                <span className={pFits ? 'text-ok mono' : 'text-warn mono'}>
                  {p.bboxMm[0]}×{p.bboxMm[1]}
                </span>
              </button>
            );
          })}
        </div>
      </aside>

      <div className="sublab-main">
        <div className="manufacturing-grid">
          <div className="physics-card">
            <div className="pane-badge">
              {archDef.code} PRINT BED ({bedSize} × {bedSize} MM) — {orientation.toUpperCase()}
            </div>
            <svg viewBox="-145 -145 290 290" className="bed-svg">
              <rect x={-bedSize * 0.5} y={-bedSize * 0.5} width={bedSize} height={bedSize} fill="#101318" stroke="#3A414A" strokeWidth="1.4" />
              {Array.from({ length: Math.floor(bedSize / 20) + 1 }).map((_, idx) => {
                const pos = -bedSize * 0.5 + idx * 20;
                return (
                  <g key={idx}>
                    <line x1={pos} y1={-bedSize * 0.5} x2={pos} y2={bedSize * 0.5} stroke="#1B2027" strokeWidth="0.6" />
                    <line x1={-bedSize * 0.5} y1={pos} x2={bedSize * 0.5} y2={pos} stroke="#1B2027" strokeWidth="0.6" />
                  </g>
                );
              })}
              {brimEnabled && (
                <rect x={-effW * 0.5} y={-effH * 0.5} width={effW} height={effH} fill="none" stroke="#63B3D5" strokeWidth="0.8" strokeDasharray="3 2" />
              )}
              <rect
                x={-part.bboxMm[0] * 0.5}
                y={-part.bboxMm[1] * 0.5}
                width={part.bboxMm[0]}
                height={part.bboxMm[1]}
                fill={fits ? 'rgba(88,169,138,0.16)' : 'rgba(255,107,37,0.22)'}
                stroke={fits ? '#58A98A' : '#FF6B25'}
                strokeWidth="1.5"
              />
              <text x={0} y={-4} textAnchor="middle" fill="#F2F4F6" fontSize="8" fontFamily="Inter">
                {part.name}
              </text>
              <text x={0} y={9} textAnchor="middle" fill="#9BA4AE" fontSize="7" fontFamily="JetBrains Mono">
                {part.bboxMm[0]} × {part.bboxMm[1]} × {part.bboxMm[2]} mm (Qty {part.qty})
              </text>
            </svg>
          </div>

          <div className="physics-card">
            <div className="pane-badge">NOMINAL FDM SLICER & VOLUME ESTIMATE</div>
            <div className={`validation-banner ${fits ? 'ok' : 'warn'}`} style={{ marginBottom: 10 }}>
              {fits ? <CheckCircle2 size={14} /> : <AlertTriangle size={14} />}
              <span>
                {fits
                  ? `FITS ${bedSize}×${bedSize} mm BED (margin ${((bedSize - Math.max(effW, effH)) * 0.5).toFixed(1)} mm/side).`
                  : `OVERSIZED FOR ${bedSize}×${bedSize} mm BED — use segmented print parts.`}
              </span>
            </div>

            <div className="spec-grid">
              <div className="spec-row"><span>Architecture</span><strong className="mono-accent">{archDef.code}</strong></div>
              <div className="spec-row"><span>Material</span><strong className="mono">{part.material}</strong></div>
              <div className="spec-row"><span>Nozzle / Layer</span><strong className="mono">0.4 mm / {part.layerHeightMm.toFixed(2)} mm</strong></div>
              <div className="spec-row"><span>Walls / Speed</span><strong className="mono">{part.walls} walls · {part.outerSpeedMmS} mm/s</strong></div>
              <div className="spec-row"><span>Est. Volume (Mesh)</span><strong className="mono">{part.estVolumeCm3.toFixed(1)} cm³ (est.)</strong></div>
              <div className="spec-row"><span>Est. Mass</span><strong className="mono">{estMassG.toFixed(1)} g (est.)</strong></div>
            </div>

            <p className="muted-p" style={{ marginTop: 10 }}>{part.note}</p>
          </div>
        </div>
      </div>
    </div>
  );
};

const ArchitectureBomAndExports: React.FC = () => {
  const activeArch = useArchitectureStore((s) => s.activeArchitecture);
  const archDef = getArchitecture(activeArch);
  const eccentricity = useSimulationStore((s) => s.eccentricity);

  const exportArchBomCsv = () => {
    const header = 'ItemNo,PartNumber,Name,Category,Qty,Material,Specification,Sourcing,Status';
    const rows = archDef.bom.map(
      (b) =>
        `${b.itemNo},"${b.partNumber}","${b.name}","${b.category}",${b.qty},"${b.material}","${b.specification.replace(/"/g, '""')}","${b.sourcing}","${b.status}"`
    );
    const blob = new Blob([[header, ...rows].join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${archDef.code}-bill-of-materials.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="archive-shell">
      <div className="archive-header">
        <div>
          <div className="mono-label">{archDef.code} · {archDef.shortLabel}</div>
          <h2 className="panel-title">Architecture Bill of Materials & Asset Exports</h2>
        </div>
        <div className="btn-row">
          <button type="button" className="eng-btn" onClick={() => exportWarpedDialSvgFile(eccentricity)}>
            <Download size={13} /> Dial SVG (250 mm)
          </button>
          <button type="button" className="eng-btn" onClick={() => exportDialMarkersCsv(eccentricity)}>
            <Download size={13} /> Angles CSV
          </button>
          <button type="button" className="eng-btn" onClick={exportArchBomCsv}>
            <Download size={13} /> {archDef.code} BOM CSV
          </button>
          <button type="button" className="eng-btn accent" onClick={() => exportAssemblyJson(eccentricity)}>
            <Download size={13} /> Config JSON
          </button>
          <button type="button" className="eng-btn" onClick={() => exportBomCsv()}>
            <Download size={13} /> TD-01 Full BOM CSV
          </button>
        </div>
      </div>

      <table className="eng-table">
        <thead>
          <tr>
            <th>#</th>
            <th>Part No.</th>
            <th>Component</th>
            <th>Category</th>
            <th>Qty</th>
            <th>Material</th>
            <th>Specification</th>
            <th>Sourcing</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {archDef.bom.map((b) => (
            <tr key={b.itemNo}>
              <td className="mono">{b.itemNo}</td>
              <td className="mono-accent">{b.partNumber}</td>
              <td>{b.name}</td>
              <td>{b.category}</td>
              <td className="mono">{b.qty}</td>
              <td>{b.material}</td>
              <td className="mono">{b.specification}</td>
              <td>{b.sourcing}</td>
              <td>{b.status}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export const ManufacturingWorkspace: React.FC = () => {
  const tab = useViewportStore((s) => s.manufacturingTab);
  const setTab = useViewportStore((s) => s.setManufacturingTab);

  return (
    <div className="workspace-tabbed-shell">
      <div className="subnav-bar">
        {(
          [
            ['printBed', 'FDM Print Bed & Slicer'],
            ['testRig', 'TD-RIG-01 Tolerance Rig'],
            ['bomExports', 'Architecture BOM & Exports'],
          ] as Array<[ManufacturingSubTab, string]>
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            className={`subnav-btn ${tab === id ? 'active' : ''}`}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="subnav-body">
        {tab === 'printBed' && <PrintBedPlanner />}
        {tab === 'testRig' && <TestRigWorkspace />}
        {tab === 'bomExports' && <ArchitectureBomAndExports />}
      </div>
    </div>
  );
};
