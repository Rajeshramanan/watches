import React, { useState } from 'react';
import { BookOpen, Download } from 'lucide-react';
import {
  CASE_SPECS,
  BASELINE_ELLIPSE_GEAR_SPECS,
  PROJECT_META,
} from '../../data/clockSpecifications';
import { BILL_OF_MATERIALS } from '../../data/billOfMaterials';
import { SHAFT_COORDINATES } from '../../data/assemblyCoordinates';
import { AXIAL_STACKUP } from '../../data/stackup';
import { computeDialMarkers } from '../../simulation/clockMath';
import { useSimulationStore } from '../../stores/simulationStore';
import {
  exportAssemblyJson,
  exportBomCsv,
  exportDialMarkersCsv,
  exportWarpedDialSvgFile,
} from '../../utilities/exports';

export const TechnicalArchive: React.FC = () => {
  const [bomFilter, setBomFilter] = useState('');
  const eccentricity = useSimulationStore((s) => s.eccentricity);
  const markers = computeDialMarkers(eccentricity);

  const filteredBom = BILL_OF_MATERIALS.filter(
    (b) =>
      !bomFilter.trim() ||
      b.name.toLowerCase().includes(bomFilter.toLowerCase()) ||
      b.partNumber.toLowerCase().includes(bomFilter.toLowerCase()) ||
      b.category.toLowerCase().includes(bomFilter.toLowerCase())
  );

  return (
    <div className="archive-shell">
      <div className="archive-header">
        <div>
          <div className="mono-label">TD-01 SPECIFICATION ARCHIVE & BOM EXPLORER</div>
          <h1 className="archive-title">
            <BookOpen size={20} className="accent-icon" /> {PROJECT_META.title} — Technical Documentation
          </h1>
          <p className="muted-p">
            Mechanical representation of human time perception (not relativistic gravitational/velocity time dilation). Architecture: {PROJECT_META.architecture}.
          </p>
        </div>
        <div className="btn-row">
          <button type="button" className="eng-btn" onClick={() => exportWarpedDialSvgFile(eccentricity)}>
            <Download size={13} /> Dial SVG
          </button>
          <button type="button" className="eng-btn" onClick={() => exportDialMarkersCsv(eccentricity)}>
            <Download size={13} /> Angles CSV
          </button>
          <button type="button" className="eng-btn" onClick={() => exportBomCsv()}>
            <Download size={13} /> BOM CSV
          </button>
          <button type="button" className="eng-btn accent" onClick={() => exportAssemblyJson(eccentricity)}>
            <Download size={13} /> Assembly JSON
          </button>
        </div>
      </div>

      <div className="archive-grid">
        {/* Governing Equations */}
        <section className="archive-card">
          <div className="mono-label">MATHEMATICS OF TIME DILATION</div>
          <div className="equation-block">
            <div><code>k = (1 - e) / (1 + e)</code> &nbsp;→&nbsp; at e=0.40, k = 3/7 ≈ 0.428571</div>
            <div><code>θ(φ) = 2 · atan2(k · sin(φ/2), cos(φ/2))</code></div>
            <div><code>ω_out / ω_in = (1 - e²) / (1 + e² + 2e · cos(φ))</code></div>
            <div><code>4 · a · E(e²) = N · π · m</code> &nbsp;→&nbsp; a = 31.291977 mm, 2a = 62.583953 mm</div>
          </div>
          <div className="spec-grid" style={{ marginTop: 10 }}>
            <div className="spec-row"><span>Dial / Case OD</span><strong className="mono">{CASE_SPECS.dialDiameterMm} mm / {CASE_SPECS.outerCaseDiameterMm} mm</strong></div>
            <div className="spec-row"><span>Visible Aperture</span><strong className="mono">{CASE_SPECS.visibleDialOpeningMm} mm</strong></div>
            <div className="spec-row"><span>Lug-to-Lug / Depth</span><strong className="mono">{CASE_SPECS.lugToLugHeightMm} mm / {CASE_SPECS.nominalPrototypeDepthMm} mm</strong></div>
            <div className="spec-row"><span>Elliptical Baseline</span><strong className="mono">N={BASELINE_ELLIPSE_GEAR_SPECS.toothCount}T, m={BASELINE_ELLIPSE_GEAR_SPECS.moduleMm} mm, e={BASELINE_ELLIPSE_GEAR_SPECS.eccentricity}</strong></div>
          </div>
        </section>

        {/* Exact Dial Positions */}
        <section className="archive-card">
          <div className="mono-label">EXACT DIAL MARKER ANGLES (e = {eccentricity.toFixed(2)})</div>
          <table className="eng-table">
            <thead>
              <tr>
                <th>Marker</th>
                <th>Linear φ</th>
                <th>Dilated θ</th>
                <th>Speed Ratio</th>
              </tr>
            </thead>
            <tbody>
              {markers.map((m) => (
                <tr key={m.marker}>
                  <td>{m.label}</td>
                  <td className="mono">{m.normalAngleDeg.toFixed(1)}°</td>
                  <td className="mono-accent">{m.dilatedAngleDeg.toFixed(6)}°</td>
                  <td className="mono">{m.speedRatioAtMarker.toFixed(4)}×</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        {/* Shaft Coordinates */}
        <section className="archive-card">
          <div className="mono-label">RIGID BACKPLATE SHAFT COORDINATES (DATUM C = 0,0)</div>
          <table className="eng-table">
            <thead>
              <tr>
                <th>Shaft</th>
                <th>X (mm)</th>
                <th>Y (mm)</th>
                <th>Engineering Role</th>
              </tr>
            </thead>
            <tbody>
              {Object.values(SHAFT_COORDINATES).map((s) => (
                <tr key={s.id}>
                  <td className="mono-accent">{s.id}</td>
                  <td className="mono">{s.xMm.toFixed(3)}</td>
                  <td className="mono">{s.yMm.toFixed(3)}</td>
                  <td>{s.role}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        {/* Axial Stackup */}
        <section className="archive-card">
          <div className="mono-label">COMPLETE Z-HEIGHT STACK-UP (Z=0 AT BACKPLATE REAR)</div>
          <table className="eng-table">
            <thead>
              <tr>
                <th>Component</th>
                <th>Start Z</th>
                <th>End Z</th>
                <th>Notes</th>
              </tr>
            </thead>
            <tbody>
              {AXIAL_STACKUP.map((l) => (
                <tr key={l.id}>
                  <td>{l.name}</td>
                  <td className="mono">{l.startZMm}</td>
                  <td className="mono">{l.endZMm}</td>
                  <td className="muted-p">{l.notes}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>

      {/* Full BOM Table */}
      <section className="archive-card" style={{ marginTop: 16 }}>
        <div className="panel-header" style={{ padding: 0, border: 'none', marginBottom: 10 }}>
          <div className="mono-label">BILL OF MATERIALS ({filteredBom.length} LINE ITEMS)</div>
          <input
            type="text"
            value={bomFilter}
            onChange={(e) => setBomFilter(e.target.value)}
            placeholder="Search BOM..."
            className="eng-input"
            style={{ width: 220 }}
          />
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table className="eng-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Part No.</th>
                <th>Name</th>
                <th>Category</th>
                <th>Qty</th>
                <th>Material</th>
                <th>Specification</th>
                <th>Sourcing</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {filteredBom.map((b) => (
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
      </section>
    </div>
  );
};
