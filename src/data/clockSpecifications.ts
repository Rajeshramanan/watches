/**
 * Canonical physical specifications for TD-01 TIME DILATION.
 * All length dimensions are in millimetres (mm) unless explicitly noted.
 * Single source of truth for 3D geometry, kinematics, BOM, and manufacturing.
 */

export const PROJECT_META = {
  code: 'TD-01',
  title: 'TIME DILATION',
  subtitle: 'The Mechanics of Perception',
  signature: 'Every second is equal. Not every second feels equal.',
  architecture: 'Option A — Full Three-Hand Mechanical Elliptical Transmission',
  rigCode: 'TD-RIG-01',
} as const;

export const CASE_SPECS = {
  dialDiameterMm: 250,
  dialRadiusMm: 125,
  outerCaseDiameterMm: 268,
  internalCaseDiameterMm: 260,
  visibleDialOpeningMm: 242,
  lugToLugHeightMm: 310,
  nominalPrototypeDepthMm: 140,
  dialThicknessMm: 3,
  crownDiameterMm: 22,
  crownAxialLengthMm: 15,
  bezelHeightMm: 10,
  caseShellThicknessMm: 4,
  transparentCoverThicknessMm: 2,
} as const;

export const BACKPLATE_SPECS = {
  widthMm: 208,
  heightMm: 208,
  thicknessMm: 6,
  cornerChamferMm: 34,
  ribThicknessMm: 4,
  standoffXMm: 96,
  standoffYMm: 68,
} as const;

export const BASELINE_ELLIPSE_GEAR_SPECS = {
  eccentricity: 0.40,
  toothCount: 40,
  moduleMm: 1.5,
  faceWidthMm: 6,
  pressureAngleDeg: 20,
  addendumFactor: 1.0, // 1.5 mm at m = 1.5
  dedendumFactor: 1.1333333333, // 1.7 mm at m = 1.5 (1.7 / 1.5)
  addendumMm: 1.5,
  dedendumMm: 1.7,
  clearanceMm: 0.20,
  backlashMm: 0.20,
  // Reference mathematical values from specification at e = 0.40, N = 40, m = 1.5:
  refMajorSemiAxisMm: 31.2919766723,
  refMinorSemiAxisMm: 28.6795703491,
  refFocalOffsetMm: 12.5167906689,
  refCentreDistanceMm: 62.5839533446,
  refMinFocalRadiusMm: 18.7751860034,
  refMaxFocalRadiusMm: 43.8087673412,
  refCircularPitchMm: 4.7123889804,
} as const;

export const HAND_SPECS = {
  hour: {
    id: 'hour' as const,
    forwardLengthMm: 76,
    counterweightRadiusMm: 25,
    bladeThicknessMm: 1.2,
    shaftDiameterMm: 10,
    zStartMm: 94,
    zEndMm: 95.2,
  },
  minute: {
    id: 'minute' as const,
    forwardLengthMm: 108,
    counterweightRadiusMm: 30,
    bladeThicknessMm: 1.2,
    shaftDiameterMm: 6,
    zStartMm: 97,
    zEndMm: 98.2,
  },
  second: {
    id: 'second' as const,
    forwardLengthMm: 117,
    counterweightRadiusMm: 32,
    bladeThicknessMm: 0.8,
    shaftDiameterMm: 3,
    zStartMm: 100,
    zEndMm: 100.8,
  },
} as const;

export const COAXIAL_SHAFT_SPECS = {
  secondRod: {
    name: 'Seconds Rod (Axis C)',
    material: '304 Stainless Steel',
    outerDiameterMm: 3,
    innerDiameterMm: 0,
    nominalLengthMm: 68,
    axisColor: '#FF7020',
  },
  minuteTube: {
    name: 'Minute Hollow Tube (Axis C)',
    material: 'Brass / 6061 Aluminium',
    outerDiameterMm: 6,
    innerDiameterMm: 4,
    nominalLengthMm: 52,
    axisColor: '#7198AE',
  },
  hourTube: {
    name: 'Hour Hollow Tube (Axis C)',
    material: 'Brass / 6061 Aluminium',
    outerDiameterMm: 10,
    innerDiameterMm: 8,
    nominalLengthMm: 36,
    axisColor: '#B28A45',
  },
} as const;

export const BEARING_CATALOG = {
  '623ZZ': { code: '623ZZ', boreMm: 3, odMm: 10, widthMm: 4, type: 'Shielded deep-groove ball bearing' },
  '686ZZ': { code: '686ZZ', boreMm: 6, odMm: 13, widthMm: 5, type: 'Shielded thin-section ball bearing' },
  '6800ZZ': { code: '6800ZZ', boreMm: 10, odMm: 19, widthMm: 5, type: 'Shielded thin-section ball bearing' },
  '625ZZ': { code: '625ZZ', boreMm: 5, odMm: 16, widthMm: 5, type: 'Shielded ball bearing (Test Rig & Secondary)' },
  'BUSHING_3_4': { code: 'BUSH-3x4x4', boreMm: 3, odMm: 4, widthMm: 4, type: 'PTFE/Bronze nested sleeve bushing' },
  'BUSHING_6_8': { code: 'BUSH-6x8x5', boreMm: 6, odMm: 8, widthMm: 5, type: 'PTFE/Bronze nested sleeve bushing' },
} as const;

export const MOTOR_SPECS = {
  model: 'NEMA 17 Pancake Stepper (17HS08-1004S class)',
  faceWidthMm: 42,
  faceHeightMm: 42,
  bodyDepthMm: 23,
  mountingHoleSpacingMm: 31,
  pilotDiameterMm: 22.3,
  shaftDiameterMm: 5,
  bracketThicknessMm: 5,
  stepsPerRevolution: 200,
  nominalRpm: 1,
  pulleyTeeth: 20,
  pulleyPitchDiameterMm: (20 * 2) / Math.PI, // GT2 2mm pitch: ~12.7324 mm
  beltWidthMm: 6,
  beltPitchLengthMm: 140,
  pulleyCentreDistanceMm: 50,
  pulleyRatio: 1,
} as const;

export const TEST_RIG_SPECS = {
  code: 'TD-RIG-01',
  baseplateWidthMm: 170,
  baseplateHeightMm: 110,
  baseplateThicknessMm: 12,
  cornerRadiusMm: 4,
  inputCenterMm: { x: 53, y: 55 },
  outputCenterMm: { x: 115.583953, y: 55 },
  shaftSpacingMm: 62.583953,
  bearingType: '625ZZ',
  bearingCount: 4,
  shaftDiameterMm: 5,
  nominalShaftLengthMm: 30,
  bearingPocketStartDiaMm: 16.1,
  bearingPocketDepthMm: 5,
  centralShoulderMm: 2,
  throughHoleClearanceMm: 5.5,
  gearBottomZMm: 14,
  gearTopZMm: 20,
  mountingHolesMm: [
    { x: 8, y: 8 },
    { x: 162, y: 8 },
    { x: 8, y: 102 },
    { x: 162, y: 102 },
  ],
  mountingHoleDiameterMm: 4.5,
  calibrationCouponPocketsMm: [15.9, 16.0, 16.1, 16.2, 16.3],
} as const;

export const REFERENCE_MARKER_ANGLES_DEG: readonly { marker: number; label: string; angleDeg: number }[] = [
  { marker: 12, label: '12', angleDeg: 0.000000 },
  { marker: 1, label: '1', angleDeg: 13.101773 },
  { marker: 2, label: '2', angleDeg: 27.795772 },
  { marker: 3, label: '3', angleDeg: 46.397181 },
  { marker: 4, label: '4', angleDeg: 73.173551 },
  { marker: 5, label: '5', angleDeg: 115.971537 },
  { marker: 6, label: '6', angleDeg: 180.000000 },
  { marker: 7, label: '7', angleDeg: 244.028463 },
  { marker: 8, label: '8', angleDeg: 286.826449 },
  { marker: 9, label: '9', angleDeg: 313.602819 },
  { marker: 10, label: '10', angleDeg: 332.204228 },
  { marker: 11, label: '11', angleDeg: 346.898227 },
];

export const SIMULATION_SPEED_PRESETS = [
  0.1, 0.25, 0.5, 1, 2, 5, 10, 30, 60, 120, 720,
] as const;

export type FinishVariant = 'stealth' | 'gold';
export type GearMaterialVariant = 'graphite' | 'ivory' | 'bronze' | 'translucent' | 'blueprint';
export type RenderViewMode =
  | 'cinematic'
  | 'blueprint'
  | 'xray'
  | 'wireframe'
  | 'clay'
  | 'powerflow'
  | 'crossSection'
  | 'manufacturing'
  | 'isolated'
  | 'ghost';
