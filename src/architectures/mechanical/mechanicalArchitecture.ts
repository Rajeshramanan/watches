import { ArchitectureDefinition } from '../architectureTypes';
import { COMPONENT_REGISTRY } from '../../data/componentRegistry';
import { AXIAL_STACKUP } from '../../data/stackup';
import { BILL_OF_MATERIALS } from '../../data/billOfMaterials';

export const MECHANICAL_ARCHITECTURE: ArchitectureDefinition = {
  id: 'A',
  code: 'TD-01',
  shortLabel: 'A — MECHANICAL',
  name: 'Triple Elliptical Transmission',
  tagline: 'Six functional elliptical gears · Single constant-speed motor',
  summary:
    'Pure mechanical computation: one NEMA 17 stepper at 1 RPM drives a 60:1 minute reduction, a 12:1 hour reduction, and three independent focus-pivoted elliptical gear pairs.',
  ellipticalGearCount: 6,
  motorAxisCount: 1,
  roundGearCount: 12,
  nominalDepthMm: 140,
  depthTargetNote: 'Preliminary 140 mm packaging envelope (-33 to +107 mm).',
  dynamicEccentricitySupported: false,
  dynamicEccentricityNote:
    'Mechanically fixed at e = 0.40 in physical hardware. Adjusting eccentricity in software explores alternative gear sets and dial markings.',
  homingCapability: 'Common-Cycle Only',
  homingDescription:
    'All three hands are mechanically coupled to one motor. Cannot independently re-home a single hand; recovery requires advancing the common shaft via RTC delta or full mechanical phase re-indexing.',
  caseShellZRangeMm: [-30, 105],
  dialZMm: 89,
  handZPositionsMm: { hour: 94, minute: 97, second: 100 },
  crystalZMm: 106,
  rearCoverZMm: -33,
  components: COMPONENT_REGISTRY.map((c) => ({ ...c })),
  stackup: AXIAL_STACKUP.map((s) => ({
    id: s.id,
    name: s.name,
    startZMm: s.startZMm,
    endZMm: s.endZMm,
    thicknessMm: s.thicknessMm,
    subsystem: s.subsystem,
    notes: s.notes,
  })),
  bom: BILL_OF_MATERIALS.map((b) => ({ ...b })),
  electronicsNodes: [
    { id: 'psu', label: '12 V DC PSU', sub: '2 A Rail', x: 20, y: 24, w: 120, h: 50, componentId: 'power-cable', details: 'External 12 V DC regulated brick feeding motor driver VMOT and 5 V buck input.' },
    { id: 'buck', label: '5 V Buck', sub: 'MP1584 / LM2596', x: 180, y: 24, w: 120, h: 50, componentId: 'electronics-board', details: 'Steps 12 V down to clean 5 V logic rail for ESP32, DS3231, and Hall sensors.' },
    { id: 'rtc', label: 'DS3231 RTC', sub: '±2 ppm + CR2032', x: 180, y: 112, w: 120, h: 50, componentId: 'electronics-board', details: 'Temperature-compensated quartz oscillator maintaining wall time across mains outages.' },
    { id: 'esp32', label: 'ESP32 MCU', sub: '1 RPM Timer', x: 340, y: 68, w: 130, h: 66, componentId: 'electronics-board', details: 'Generates constant 213.33 Hz STEP/DIR pulses (1/64 microstep) locked to RTC without per-hand software warping.' },
    { id: 'tmc', label: 'TMC2209', sub: '1/64 StealthChop', x: 510, y: 68, w: 130, h: 66, componentId: 'electronics-board', details: 'Single silent stepper driver channel commanding the common NEMA 17 input motor.' },
    { id: 'motor', label: 'NEMA 17', sub: '42×42 · 1 RPM', x: 510, y: 170, w: 130, h: 56, componentId: 'stepper-motor', details: 'Sole electromechanical actuator driving GT2 20T pulley at constant 1.0000 RPM CCW.' },
    { id: 'hall', label: '3× Hall Sensors', sub: 'S / M / H Phase', x: 340, y: 170, w: 130, h: 56, componentId: 'hall-sensors', details: 'Monitors common-cycle phase alignment; independent gear slip requires physical recalibration.' },
    { id: 'fram', label: 'Optional FRAM', sub: 'Position log', x: 20, y: 112, w: 120, h: 50, componentId: 'electronics-board', details: 'Non-volatile FRAM logging step count prior to brown-out.' },
  ],
  electronicsWires: [
    { d: 'M140,49 L180,49', color: '#FF6B25' },
    { d: 'M140,40 L575,40 L575,68', color: '#FF6B25', dashed: true },
    { d: 'M300,49 L340,85', color: '#63B3D5' },
    { d: 'M300,137 L340,112', color: '#63B3D5' },
    { d: 'M140,137 L340,122', color: '#59636F', dashed: true },
    { d: 'M470,101 L510,101', color: '#FF6B25' },
    { d: 'M575,134 L575,170', color: '#FF6B25' },
    { d: 'M405,134 L405,170', color: '#58A98A' },
  ],
  printableParts: [
    { id: 'a-backplate', name: 'Main Bearing Backplate (TD-01)', bboxMm: [208, 208, 10], qty: 1, material: 'PETG', layerHeightMm: 0.20, walls: 6, outerSpeedMmS: '35–45', estVolumeCm3: 158.4, note: 'Fits 220×220 mm tightly (6 mm margin/side); comfortable on 256×256.' },
    { id: 'a-bridges', name: 'Bearing Bridges B1–B6', bboxMm: [196, 196, 5], qty: 6, material: 'PETG', layerHeightMm: 0.20, walls: 5, outerSpeedMmS: '35–45', estVolumeCm3: 24.5, note: 'Requires final solid-body clearance check against 100T bull gear.' },
    { id: 'a-dial-sector', name: 'Warped Dial Sector (1/4)', bboxMm: [125, 125, 3], qty: 4, material: 'PLA+', layerHeightMm: 0.16, walls: 5, outerSpeedMmS: '30', estVolumeCm3: 36.8, note: 'Segmented for 220×220 mm PEI plates; full Ø250 mm fits 256×256 only.' },
    { id: 'a-bezel-seg', name: 'Front Bezel Segment (1/4)', bboxMm: [134, 134, 10], qty: 4, material: 'PETG', layerHeightMm: 0.20, walls: 5, outerSpeedMmS: '35', estVolumeCm3: 26.2, note: '4 quadrants required on both beds (Ø268 mm OD).' },
    { id: 'a-shell-seg', name: 'Outer Case Segment (1/4, 135 mm)', bboxMm: [134, 134, 135], qty: 4, material: 'PETG', layerHeightMm: 0.20, walls: 6, outerSpeedMmS: '35', estVolumeCm3: 112.0, note: 'Deep 135 mm housing segments for full triple-plane stack.' },
    { id: 'a-elliptical', name: '40T Elliptical Gear (Vis-Grade)', bboxMm: [66, 61, 6], qty: 6, material: 'PLA+', layerHeightMm: 0.16, walls: 5, outerSpeedMmS: '25–35', estVolumeCm3: 14.2, note: 'Requires rack-cutter envelope upgrade prior to physical production.' },
    { id: 'a-round-100', name: '100T Bull Gear (m=1.0)', bboxMm: [102, 102, 4], qty: 1, material: 'PLA+', layerHeightMm: 0.16, walls: 5, outerSpeedMmS: '25–35', estVolumeCm3: 16.5, note: 'Largest round gear in P3.' },
    { id: 'a-rig', name: 'TD-RIG-01 Test Baseplate', bboxMm: [170, 110, 12], qty: 1, material: 'PLA+', layerHeightMm: 0.16, walls: 5, outerSpeedMmS: '30', estVolumeCm3: 210.4, note: 'Validated printable tolerance test fixture.' },
  ],
  limitations: [
    'Exact pitch-ellipse geometry (4a·E(e²) = N·π·m) and angular mappings are analytically verified.',
    'Non-circular tooth flanks are visualization-grade and require rack-cutter envelope validation before manufacturing.',
    'Bearing bridges (B1–B6) require final CAD interference checks against 100T and elliptical tips.',
    'NEMA 17 torque margin must be measured physically across the 2.3333× peak speed phase.',
    'The 140 mm nominal depth is a preliminary packaging target.',
  ],
};
