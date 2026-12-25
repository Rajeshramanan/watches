import React, { useState } from 'react';
import { Search, Focus, ChevronDown, ChevronRight } from 'lucide-react';
import { getArchitecture } from '../../architectures/architectureRegistry';
import { useArchitectureStore } from '../../stores/architectureStore';
import { useAssemblyStore } from '../../stores/assemblyStore';
import { useViewportStore } from '../../stores/viewportStore';
import { BASELINE_ELLIPSE_GEAR_SPECS, CASE_SPECS } from '../../data/clockSpecifications';
import { computeDialMarkers } from '../../simulation/clockMath';
import { useSimulationStore } from '../../stores/simulationStore';

interface DocSection {
  id: string;
  title: string;
  keywords: string;
  render: (focusPart: (partId: string) => void) => React.ReactNode;
}

export const DocumentationReference: React.FC = () => {
  const [query, setQuery] = useState('');
  const [openMap, setOpenMap] = useState<Record<string, boolean>>({
    architecture: true,
    math: true,
    transmission: true,
  });

  const activeArch = useArchitectureStore((s) => s.activeArchitecture);
  const archDef = getArchitecture(activeArch);
  const eccentricity = useSimulationStore((s) => s.eccentricity);
  const markers = computeDialMarkers(eccentricity);

  const selectComponent = useAssemblyStore((s) => s.selectComponent);
  const isolateComponent = useAssemblyStore((s) => s.isolateComponent);
  const requestFocusComponent = useAssemblyStore((s) => s.requestFocusComponent);
  const setActiveSection = useViewportStore((s) => s.setActiveSection);

  const focusPartIn3D = (partId: string) => {
    setActiveSection('assembly');
    selectComponent(partId);
    isolateComponent(null);
    requestFocusComponent(partId);
  };

  const PartLink: React.FC<{ id: string; label: string }> = ({ id, label }) => (
    <button type="button" className="doc-3d-link" onClick={() => focusPartIn3D(id)} title={`Focus ${id} in 3D`}>
      <Focus size={11} /> {label}
    </button>
  );

  const sections: DocSection[] = [
    {
      id: 'architecture',
      title: '1. Architecture Overview',
      keywords: 'td-01 td-02 mechanical hybrid open-heart option',
      render: () => (
        <div className="doc-block">
          <p>
            Active architecture: <strong>{archDef.code} — {archDef.name}</strong>. {archDef.summary}
          </p>
          <p className="muted-p">
            Notice: TIME / DILATION is a mechanical representation of perceived duration, not physical relativistic time dilation.
          </p>
        </div>
      ),
    },
    {
      id: 'specs',
      title: '2. Technical Specifications',
      keywords: 'diameter case lug depth bezel crown dimensions',
      render: () => (
        <div className="spec-grid">
          <div className="spec-row"><span>Dial / Visible Opening</span><strong className="mono">{CASE_SPECS.dialDiameterMm} mm / {CASE_SPECS.visibleDialOpeningMm} mm</strong></div>
          <div className="spec-row"><span>Outer Case / Lug-to-Lug</span><strong className="mono">{CASE_SPECS.outerCaseDiameterMm} mm / {CASE_SPECS.lugToLugHeightMm} mm</strong></div>
          <div className="spec-row"><span>Preliminary Depth ({archDef.code})</span><strong className="mono">~{archDef.nominalDepthMm} mm</strong></div>
          <div className="spec-row"><span>Elliptical Gears / Motors</span><strong className="mono">{archDef.ellipticalGearCount} gears / {archDef.motorAxisCount} motor axes</strong></div>
        </div>
      ),
    },
    {
      id: 'math',
      title: '3. Mathematics & Dilated Dial Coordinates',
      keywords: 'atan2 eccentricity k ratio velocity marker 60 ticks',
      render: () => (
        <div className="doc-block">
          <div className="equation-block">
            <div><code>k = (1 - e) / (1 + e)</code> &nbsp;(at e = 0.40, k = 3/7 = 0.428571)</div>
            <div><code>θ(φ) = 2 · atan2(k · sin(φ/2), cos(φ/2))</code></div>
            <div><code>ω_out / ω_in = (1 - e²) / (1 + e² + 2e·cos(φ))</code></div>
          </div>
          <table className="eng-table compact" style={{ marginTop: 8 }}>
            <thead><tr><th>Marker</th><th>Linear φ</th><th>Dilated θ</th><th>Speed Ratio</th></tr></thead>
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
        </div>
      ),
    },
    {
      id: 'geometry',
      title: '4. Mechanical Geometry & Coaxial Shafts (3D Focus Links)',
      keywords: 'shaft coaxial 3mm 6mm 10mm elliptical pitch 62.584 bearings',
      render: () => (
        <div className="doc-block">
          <p>
            Coaxial Axis C nests three concentric shafts: <PartLink id="second-rod" label="Ø3 mm Seconds Rod" />,{' '}
            <PartLink id="minute-tube" label="Ø6/Ø4 mm Minute Tube" />, and <PartLink id="hour-tube" label="Ø10/Ø8 mm Hour Tube" />.
          </p>
          <p>
            Elliptical pitch geometry satisfies <code>4·a·E(e²) = N·π·m</code> giving 2a = {BASELINE_ELLIPSE_GEAR_SPECS.refCentreDistanceMm.toFixed(6)} mm.
            Inspect <PartLink id="dial-numerals" label="Warped 3D Numerals" /> or <PartLink id="bearings-set" label="External 623ZZ/686ZZ/6800ZZ Bearings" /> directly in 3D.
          </p>
        </div>
      ),
    },
    {
      id: 'transmission',
      title: '5. Transmission & Electrical Design',
      keywords: 'reduction 60:1 12:1 stepper tmc2209 esp32 ds3231 hall homing',
      render: () => (
        <div className="doc-block">
          <p>
            <strong>Homing Mode:</strong> {archDef.homingCapability}. {archDef.homingDescription}
          </p>
          <p>
            Inspect <PartLink id="electronics-board" label="Control PCB" /> and <PartLink id="hall-sensors" label="Hall Index Sensors" /> in the 3D viewport.
          </p>
        </div>
      ),
    },
    {
      id: 'assembly',
      title: '6. Axial Stack-Up & Assembly Order',
      keywords: 'z-stackup stack assembly sequence rear front',
      render: () => (
        <table className="eng-table compact">
          <thead><tr><th>Layer</th><th>Start Z (mm)</th><th>End Z (mm)</th><th>Notes</th></tr></thead>
          <tbody>
            {archDef.stackup.map((s) => (
              <tr key={s.id}>
                <td>{s.name}</td>
                <td className="mono">{s.startZMm}</td>
                <td className="mono">{s.endZMm}</td>
                <td className="muted-p">{s.notes}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ),
    },
    {
      id: 'manufacturing',
      title: '7. Manufacturing, Calibration & Testing',
      keywords: 'fdm pla petg print bed slicer td-rig-01 calibration',
      render: () => (
        <div className="doc-block">
          <p>
            Recommended FDM baseline: 0.4 mm nozzle, 0.16 mm layer height for gears (5 perimeters, 25–35 mm/s outer wall), 0.20 mm for structural plates. Print the TD-RIG-01 calibration coupon (15.9–16.3 mm pockets) before fabricating main plates.
          </p>
        </div>
      ),
    },
    {
      id: 'limitations',
      title: '8. Engineering Limitations',
      keywords: 'limitations caveats visualization teeth unvalidated',
      render: () => (
        <ul className="doc-list">
          {archDef.limitations.map((lim, idx) => (
            <li key={idx}>{lim}</li>
          ))}
        </ul>
      ),
    },
  ];

  const q = query.trim().toLowerCase();
  const visible = sections.filter(
    (s) => !q || s.title.toLowerCase().includes(q) || s.keywords.includes(q)
  );

  return (
    <div className="docs-shell">
      <div className="docs-header">
        <div>
          <div className="mono-label">LEVEL 4 REFERENCE · {archDef.code}</div>
          <h2 className="panel-title">Searchable Engineering Documentation</h2>
        </div>
        <div className="docs-search-wrap">
          <Search size={13} className="muted-p" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search equations, bearings, homing, Z-stack..."
            className="eng-input"
            style={{ width: 280 }}
          />
        </div>
      </div>

      <div className="docs-accordion">
        {visible.map((sec) => {
          const isOpen = openMap[sec.id] ?? false;
          return (
            <div key={sec.id} className="doc-section">
              <button
                type="button"
                className="doc-section-toggle"
                onClick={() => setOpenMap((m) => ({ ...m, [sec.id]: !isOpen }))}
              >
                {isOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                <span>{sec.title}</span>
              </button>
              {isOpen && <div className="doc-section-body">{sec.render(focusPartIn3D)}</div>}
            </div>
          );
        })}
      </div>
    </div>
  );
};
