import React, { useEffect, useState } from 'react';
import { ClipboardCheck, AlertTriangle, Download, Printer } from 'lucide-react';
import { getArchitecture } from '../../architectures/architectureRegistry';
import { ArchitectureId } from '../../architectures/architectureTypes';
import { useArchitectureStore } from '../../stores/architectureStore';

export type ValidationStatus =
  | 'Concept'
  | 'Calculated'
  | 'Simulation tested'
  | 'Physical test required'
  | 'Physically validated';

export interface ValidationItem {
  id: string;
  category: string;
  title: string;
  status: ValidationStatus;
  testDate: string;
  measuredAngularError: string;
  skippedTeeth: string;
  bindingLocations: string;
  measuredTorque: string;
  noiseObservations: string;
  motorTemperature: string;
  printerSettings: string;
  material: string;
  gearWear: string;
  testDuration: string;
  observations: string;
}

const DEFAULT_CHECKLIST: ValidationItem[] = [
  { id: 'v-phase', category: 'Elliptical gear phase', title: 'Initial r_min/r_max complementary phasing & α placement invariance', status: 'Simulation tested', testDate: '2026-12-15', measuredAngularError: '< 0.0001° (analytical)', skippedTeeth: '0 (pitch sim)', bindingLocations: 'None', measuredTorque: 'N/A', noiseObservations: 'N/A', motorTemperature: 'N/A', printerSettings: 'N/A', material: 'Software Kernel', gearWear: 'N/A', testDuration: 'Unit suite', observations: 'Slow-at-12 / fast-at-6 preserved across alphaDeg -180..+180°.' },
  { id: 'v-swept', category: 'Full-revolution swept envelopes', title: '360° swept tooth-tip locus around C(0,0) and S(2a·cos α, 2a·sin α)', status: 'Calculated', testDate: '2026-12-15', measuredAngularError: 'r_max+add = 45.31 mm', skippedTeeth: 'N/A', bindingLocations: 'Aperture trim check', measuredTorque: 'N/A', noiseObservations: 'N/A', motorTemperature: 'N/A', printerSettings: 'N/A', material: 'CAD Envelope', gearWear: 'N/A', testDuration: '96-step sweep', observations: 'Used to generate Open-Heart dial aperture & bridge perimeter.' },
  { id: 'v-contact', category: 'Gear-to-gear contact', title: 'Conjugate non-circular tooth meshing & rack-cutter undercut clearance', status: 'Physical test required', testDate: '', measuredAngularError: '', skippedTeeth: '', bindingLocations: '', measuredTorque: '', noiseObservations: '', motorTemperature: '', printerSettings: '0.4 nozzle / 0.16 mm', material: 'PLA+ / PETG', gearWear: '', testDuration: '', observations: '3D viewport renders visualization-grade involute teeth; conjugate envelope verification required on printed pair.' },
  { id: 'v-bridge', category: 'Gear-to-bridge clearance', title: 'Front movement bridge Z=24..28 vs elliptical pair Z=17..23 axial air gap', status: 'Calculated', testDate: '2026-12-15', measuredAngularError: '1.0 mm Z gap (nominal)', skippedTeeth: 'N/A', bindingLocations: 'Bridge legs clear rim', measuredTorque: 'N/A', noiseObservations: 'N/A', motorTemperature: 'N/A', printerSettings: '', material: '', gearWear: '', testDuration: '', observations: 'Requires physical test print check with shaft axial endplay.' },
  { id: 'v-dial', category: 'Gear-to-dial clearance', title: 'Open-Heart aperture trim & dial rear face vs elliptical gears (Z=29 vs Z=23)', status: 'Calculated', testDate: '2026-12-15', measuredAngularError: '6.0 mm dial-to-gear Z clearance', skippedTeeth: 'N/A', bindingLocations: 'None', measuredTorque: 'N/A', noiseObservations: 'N/A', motorTemperature: 'N/A', printerSettings: '', material: '', gearWear: '', testDuration: '', observations: 'Bridge sits in Z=24..28 intermediate plane without touching gear tips.' },
  { id: 'v-shaft', category: 'Shaft support', title: 'Dual-bearing straddle or shouldered collar restraint for S_SEC and C', status: 'Physical test required', testDate: '', measuredAngularError: '', skippedTeeth: '', bindingLocations: '', measuredTorque: '', noiseObservations: '', motorTemperature: '', printerSettings: '', material: '304 SS / Brass', gearWear: '', testDuration: '', observations: 'Confirm coaxial Ø3/Ø6/Ø10 concentricity under front exhibition bridge.' },
  { id: 'v-bearing', category: 'Bearing compatibility', title: '623ZZ / 625ZZ / 686ZZ / 6800ZZ bore press-fit & TD-RIG-01 calibration coupon', status: 'Physical test required', testDate: '', measuredAngularError: '', skippedTeeth: '', bindingLocations: '', measuredTorque: '', noiseObservations: '', motorTemperature: '', printerSettings: '', material: '', gearWear: '', testDuration: '', observations: 'Print calibration test coupon before producing main backplate.' },
  { id: 'v-motor', category: 'Motor packaging', title: '3-axis TD-02 rear motor clearance (NEMA 17 + 2× miniature steppers at 68 mm target depth)', status: 'Concept', testDate: '', measuredAngularError: '', skippedTeeth: '', bindingLocations: '', measuredTorque: '', noiseObservations: '', motorTemperature: '', printerSettings: '', material: '', gearWear: '', testDuration: '', observations: 'Preliminary Z=-18..0 mm target envelope requires selected motor datasheet envelope check.' },
  { id: 'v-coax', category: 'Concentric shaft clearance', title: 'Nested Ø3 SS rod inside Ø4/6 minute tube & Ø8/10 hour tube w/ PTFE washers', status: 'Physical test required', testDate: '', measuredAngularError: '', skippedTeeth: '', bindingLocations: '', measuredTorque: '', noiseObservations: '', motorTemperature: '', printerSettings: '', material: '', gearWear: '', testDuration: '', observations: 'Prevent parasitic drag between continuous-1 RPM seconds rod and stepped minute tube.' },
  { id: 'v-hand', category: 'Hand clearance', title: 'Hour Z=34..35.8 / Minute Z=36.5..38.3 / Seconds Z=39..40.8 vs acrylic cover Z=44..46', status: 'Calculated', testDate: '2026-12-15', measuredAngularError: '>= 3.2 mm cover clearance', skippedTeeth: 'N/A', bindingLocations: 'None', measuredTorque: 'N/A', noiseObservations: 'N/A', motorTemperature: 'N/A', printerSettings: '', material: '', gearWear: '', testDuration: '', observations: 'Check hand deflection / droop over 105 mm radius.' },
  { id: 'v-cw', category: 'Counterweight clearance', title: 'Tail radii & static mass balance of S/M/H hands + eccentric gear relief', status: 'Physical test required', testDate: '', measuredAngularError: '', skippedTeeth: '', bindingLocations: '', measuredTorque: '', noiseObservations: '', motorTemperature: '', printerSettings: '', material: 'Brass / Al', gearWear: '', testDuration: '', observations: 'Balance residual gravitational torque below motor detent torque.' },
  { id: 'v-aperture', category: 'Aperture placement', title: 'Open-Heart window α=-22° containment within Ø242 mm visible dial bezel', status: 'Simulation tested', testDate: '2026-12-15', measuredAngularError: 'Max aperture R <= 116 mm', skippedTeeth: 'N/A', bindingLocations: 'Contained < 121 mm rim', measuredTorque: 'N/A', noiseObservations: 'N/A', motorTemperature: 'N/A', printerSettings: '', material: '', gearWear: '', testDuration: 'Swept check', observations: 'Lower-right α=-22° keeps full open-heart rim inside Ø242 mm bezel.' },
  { id: 'v-numerals', category: 'Numeral visibility', title: 'Warped Arabic serif numerals (12..11) + TIME DILATION wordmark legibility near aperture', status: 'Simulation tested', testDate: '2026-12-15', measuredAngularError: 'At α=-22°, 3 & 4 remain unobstructed', skippedTeeth: 'N/A', bindingLocations: 'Watch α near 6 / 5', measuredTorque: 'N/A', noiseObservations: 'N/A', motorTemperature: 'N/A', printerSettings: '', material: '', gearWear: '', testDuration: 'Visual audit', observations: 'Lower-right placement preserves stretched numeral 6 and upper compressed 10..2.' },
  { id: 'v-depth', category: 'Case depth', title: 'Hybrid ~68 mm validated prototype depth vs TD-01 140 mm reference depth', status: 'Concept', testDate: '', measuredAngularError: '', skippedTeeth: '', bindingLocations: '', measuredTorque: '', noiseObservations: '', motorTemperature: '', printerSettings: '', material: '', gearWear: '', testDuration: '', observations: '50–80 mm target is a preliminary packaging objective pending physical harness & standoffs.' },
  { id: 'v-printbed', category: 'Print-bed compatibility', title: '4-sector dial/bezel/case splitting joints avoiding aperture & numeral distortion', status: 'Calculated', testDate: '2026-12-15', measuredAngularError: '< 200 mm max segment chord', skippedTeeth: 'N/A', bindingLocations: 'Clear of α=-22° window', measuredTorque: 'N/A', noiseObservations: 'N/A', motorTemperature: 'N/A', printerSettings: '', material: '', gearWear: '', testDuration: '', observations: 'Compatible with both 220×220 mm and 256×256 mm FDM beds.' },
  { id: 'v-elec', category: 'Electronics compartment', title: 'Rear PCB enclosure (-19..0 mm), TMC2209 heat dissipation & DS3231 backup', status: 'Concept', testDate: '', measuredAngularError: '', skippedTeeth: '', bindingLocations: '', measuredTorque: '', noiseObservations: '', motorTemperature: '', printerSettings: '', material: '', gearWear: '', testDuration: '', observations: 'Thermal soak test needed with silent StealthChop current setting.' },
  { id: 'v-cable', category: 'Power cable routing', title: 'Concealed 5V/12V barrel jack / USB-C strain relief channel behind rear wall mount', status: 'Concept', testDate: '', measuredAngularError: '', skippedTeeth: '', bindingLocations: '', measuredTorque: '', noiseObservations: '', motorTemperature: '', printerSettings: '', material: '', gearWear: '', testDuration: '', observations: 'Ensure bottom lug channel prevents wall stand-off pinch.' },
  { id: 'v-wallmount', category: 'Wall-mount strength requirements', title: 'French cleat / keyhole shear load capacity (> 4× prototype mass safety factor)', status: 'Physical test required', testDate: '', measuredAngularError: '', skippedTeeth: '', bindingLocations: '', measuredTorque: '', noiseObservations: '', motorTemperature: '', printerSettings: '', material: 'PETG / Steel', gearWear: '', testDuration: '', observations: 'Verify fastener pull-out strength before wall installation.' },
];

const STORAGE_KEY = 'td02_validation_records_v2';

const STATUS_OPTIONS: ValidationStatus[] = [
  'Concept',
  'Calculated',
  'Simulation tested',
  'Physical test required',
  'Physically validated',
];

export const ValidationDashboard: React.FC = () => {
  const activeArch = useArchitectureStore((s) => s.activeArchitecture);
  const archDef = getArchitecture(activeArch);
  const archStorageKey = `${STORAGE_KEY}_${activeArch}`;

  const [byArch, setByArch] = useState<Record<ArchitectureId, ValidationItem[]>>(() => {
    const load = (a: ArchitectureId): ValidationItem[] => {
      try {
        const raw = localStorage.getItem(`${STORAGE_KEY}_${a}`);
        if (raw) return JSON.parse(raw);
      } catch {
        // ignore
      }
      return DEFAULT_CHECKLIST;
    };
    return { A: load('A'), B: load('B') };
  });

  const items = byArch[activeArch];
  const [selectedId, setSelectedId] = useState<string>(items[0].id);

  useEffect(() => {
    try {
      localStorage.setItem(archStorageKey, JSON.stringify(items));
    } catch {
      // ignore
    }
  }, [archStorageKey, items]);

  const active = items.find((i) => i.id === selectedId) ?? items[0];

  const updateActive = (patch: Partial<ValidationItem>) => {
    setByArch((prev) => ({
      ...prev,
      [activeArch]: prev[activeArch].map((it) => (it.id === active.id ? { ...it, ...patch } : it)),
    }));
  };

  const exportValidationReport = () => {
    const blob = new Blob([JSON.stringify({ architecture: archDef.code, records: items }, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${archDef.code}-validation-records.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const counts = {
    simTested: items.filter((i) => i.status === 'Simulation tested').length,
    calculated: items.filter((i) => i.status === 'Calculated').length,
    physValidated: items.filter((i) => i.status === 'Physically validated').length,
    physReq: items.filter((i) => i.status === 'Physical test required').length,
  };

  return (
    <div className="sublab-layout">
      <aside className="sublab-sidebar wide">
        <div className="panel-header">
          <div>
            <div className="mono-label">VERIFICATION & PHYSICAL LOGS</div>
            <h2 className="panel-title">Engineering Validation</h2>
          </div>
          <ClipboardCheck size={15} className="accent-icon" />
        </div>

        <div className="spec-grid" style={{ marginBottom: 10 }}>
          <div className="spec-row"><span>Simulation Tested</span><strong className="mono text-ok">{counts.simTested} / {items.length}</strong></div>
          <div className="spec-row"><span>Calculated</span><strong className="mono">{counts.calculated} / {items.length}</strong></div>
          <div className="spec-row"><span>Physically Validated</span><strong className="mono-accent">{counts.physValidated} / {items.length}</strong></div>
          <div className="spec-row"><span>Physical Test Required</span><strong className="mono text-warn">{counts.physReq}</strong></div>
        </div>

        <div className="part-list-scroll">
          {items.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`stackup-row ${item.id === active.id ? 'active' : ''}`}
              onClick={() => setSelectedId(item.id)}
            >
              <span>{item.category}</span>
              <span
                className={`mono ${
                  item.status === 'Physically validated' || item.status === 'Simulation tested'
                    ? 'text-ok'
                    : item.status === 'Physical test required'
                      ? 'text-warn'
                      : 'muted-p'
                }`}
              >
                {item.status}
              </span>
            </button>
          ))}
        </div>

        <div className="btn-row" style={{ marginTop: 10 }}>
          <button type="button" className="eng-btn accent" onClick={exportValidationReport}>
            <Download size={13} /> Export Test Log JSON
          </button>
          <button type="button" className="eng-btn" onClick={() => window.print()}>
            <Printer size={13} /> Print Report
          </button>
        </div>
      </aside>

      <div className="sublab-main" style={{ overflowY: 'auto', padding: 20 }}>
        <div className="validation-detail-wrap">
          <div className="mono-label">{active.category.toUpperCase()}</div>
          <h2 style={{ margin: '4px 0 12px', fontSize: 20 }}>{active.title}</h2>

          <div className="validation-banner warn" style={{ marginBottom: 16 }}>
            <AlertTriangle size={14} />
            <span>
              Simulated verification never replaces physical validation. Record real bench measurements below before marking any item Physically Validated.
            </span>
          </div>

          <div className="form-grid-2">
            <label className="form-field">
              <span>Status</span>
              <select
                value={active.status}
                onChange={(e) => updateActive({ status: e.target.value as ValidationStatus })}
                className="eng-select"
              >
                {STATUS_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>{opt}</option>
                ))}
              </select>
            </label>
            <label className="form-field">
              <span>Test Date</span>
              <input type="date" value={active.testDate} onChange={(e) => updateActive({ testDate: e.target.value })} className="eng-input" />
            </label>
            <label className="form-field">
              <span>Measured Angular Error</span>
              <input type="text" value={active.measuredAngularError} onChange={(e) => updateActive({ measuredAngularError: e.target.value })} className="eng-input" placeholder="e.g. ±0.4°" />
            </label>
            <label className="form-field">
              <span>Skipped Teeth Count</span>
              <input type="text" value={active.skippedTeeth} onChange={(e) => updateActive({ skippedTeeth: e.target.value })} className="eng-input" placeholder="0" />
            </label>
            <label className="form-field">
              <span>Binding Locations</span>
              <input type="text" value={active.bindingLocations} onChange={(e) => updateActive({ bindingLocations: e.target.value })} className="eng-input" placeholder="e.g. 6 o'clock peak" />
            </label>
            <label className="form-field">
              <span>Measured Torque</span>
              <input type="text" value={active.measuredTorque} onChange={(e) => updateActive({ measuredTorque: e.target.value })} className="eng-input" placeholder="mN·m" />
            </label>
            <label className="form-field">
              <span>Noise Observations</span>
              <input type="text" value={active.noiseObservations} onChange={(e) => updateActive({ noiseObservations: e.target.value })} className="eng-input" placeholder="dBA / whine / chatter" />
            </label>
            <label className="form-field">
              <span>Motor Temperature</span>
              <input type="text" value={active.motorTemperature} onChange={(e) => updateActive({ motorTemperature: e.target.value })} className="eng-input" placeholder="°C after 30 min" />
            </label>
            <label className="form-field">
              <span>Printer Settings</span>
              <input type="text" value={active.printerSettings} onChange={(e) => updateActive({ printerSettings: e.target.value })} className="eng-input" placeholder="Nozzle / Layer / Walls" />
            </label>
            <label className="form-field">
              <span>Material</span>
              <input type="text" value={active.material} onChange={(e) => updateActive({ material: e.target.value })} className="eng-input" placeholder="PLA+ / PETG / Brass" />
            </label>
            <label className="form-field">
              <span>Gear Wear</span>
              <input type="text" value={active.gearWear} onChange={(e) => updateActive({ gearWear: e.target.value })} className="eng-input" placeholder="Flank polishing / dust" />
            </label>
            <label className="form-field">
              <span>Test Duration</span>
              <input type="text" value={active.testDuration} onChange={(e) => updateActive({ testDuration: e.target.value })} className="eng-input" placeholder="e.g. 30 min" />
            </label>
          </div>

          <label className="form-field" style={{ marginTop: 10 }}>
            <span>Observations</span>
            <textarea
              rows={3}
              value={active.observations}
              onChange={(e) => updateActive({ observations: e.target.value })}
              className="eng-textarea"
            />
          </label>

          {/* Explicit Engineering Limitations Disclosure */}
          <div className="limitations-box">
            <div className="mono-label">EXPLICIT ENGINEERING LIMITATIONS & PROTOTYPE BOUNDARIES</div>
            <ul>
              <li>Exact pitch-ellipse geometry (4a·E(e²) = N·π·m) and angular mappings have been mathematically calculated and unit-tested.</li>
              <li>Non-circular tooth flanks in the 3D viewport are visualization-grade and require proper rack-cutter envelope validation before production manufacturing.</li>
              <li>Bearing bridge geometry (B1–B6) represents a preliminary layout and requires final solid-body CAD interference checks.</li>
              <li>NEMA 17 motor torque margin must be physically measured across peak 2.3333× angular acceleration zones.</li>
              <li>Long-term polymer gear wear, creep, and backlash drift remain unverified without endurance testing.</li>
              <li>The 140 mm total depth is a preliminary packaging target subject to final fastener and harness routing.</li>
              <li>Hand and gear counterweight dimensions require empirical mass measurements of fabricated blades.</li>
              <li>This website is a digital horological engineering prototype, not a certified mechanical production drawing set.</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};
