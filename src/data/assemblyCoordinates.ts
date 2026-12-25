/**
 * Canonical shaft coordinates and round reduction stage layout.
 * Coordinates are in mm relative to the central coaxial output axis C (0, 0).
 * +X is right (3 o'clock), +Y is up (12 o'clock), +Z points toward the front dial.
 */

import { BASELINE_ELLIPSE_GEAR_SPECS } from './clockSpecifications';

export type ShaftId = 'C' | 'S' | 'M' | 'H' | 'A' | 'B' | 'D' | 'E' | 'MOTOR';

export interface ShaftCoordinate {
  id: ShaftId;
  label: string;
  xMm: number;
  yMm: number;
  role: string;
}

const CD = BASELINE_ELLIPSE_GEAR_SPECS.refCentreDistanceMm;

/**
 * Parametric exact coordinates derived from centre distances:
 * - S, M, H sit at exact elliptical centre distance (2a = 62.5839533446 mm) from C.
 * - Motor sits directly below S by pulley centre distance (50.000 mm).
 * - Intermediate shafts A, B, D, E satisfy exact round-gear centre distances (m=1.0 mm).
 */
export const SHAFT_COORDINATES: Record<ShaftId, ShaftCoordinate> = {
  C: {
    id: 'C',
    label: 'Coaxial Output Axis C',
    xMm: 0.0,
    yMm: 0.0,
    role: 'Concentric hour, minute, and seconds hand output shafts',
  },
  S: {
    id: 'S',
    label: 'Seconds Input Shaft S',
    xMm: CD, // 62.583953...
    yMm: 0.0,
    role: '1 RPM driven pulley shaft & Seconds elliptical input',
  },
  M: {
    id: 'M',
    label: 'Minute Input Shaft M',
    xMm: 0.0,
    yMm: CD, // 62.583953...
    role: '1/60 RPM compound output & Minute elliptical input',
  },
  H: {
    id: 'H',
    label: 'Hour Input Shaft H',
    xMm: -CD, // -62.583953...
    yMm: 0.0,
    role: '1/720 RPM final output & Hour elliptical input',
  },
  A: {
    id: 'A',
    label: 'Reduction Shaft A (R1/R2)',
    xMm: 75.263,
    yMm: 27.189,
    role: 'Compound 40T/20T shaft (R1 output, R2 input)',
  },
  B: {
    id: 'B',
    label: 'Reduction Shaft B (R2/R3)',
    xMm: 35.652,
    yMm: 32.756,
    role: 'Compound 60T/20T shaft (R2 output, R3 input)',
  },
  D: {
    id: 'D',
    label: 'Reduction Shaft D (R3/R4)',
    xMm: 21.213,
    yMm: 6.459,
    role: 'Compound 40T/20T shaft (R3 output, R4 input)',
  },
  E: {
    id: 'E',
    label: 'Reduction Shaft E (R5/R6)',
    xMm: -33.432,
    yMm: 40.622,
    role: 'Compound 60T/20T shaft (R5 output, R6 input)',
  },
  MOTOR: {
    id: 'MOTOR',
    label: 'NEMA 17 Motor Shaft',
    xMm: CD, // 62.583953...
    yMm: -50.0,
    role: '1 RPM stepper motor & GT2 20T driver pulley',
  },
};

export interface RoundGearPlacement {
  id: string;
  stage: 'R1' | 'R2' | 'R3' | 'R4' | 'R5' | 'R6';
  plane: 'P1' | 'P2' | 'P3';
  shaft: ShaftId;
  teeth: number;
  moduleMm: number;
  pitchDiameterMm: number;
  role: 'driver' | 'driven';
  train: 'minute' | 'hour';
}

export const ROUND_GEAR_PLACEMENTS: RoundGearPlacement[] = [
  // Stage R1 (20:40, 2:1, CD=30mm) on P2: S(20T) -> A(40T)
  { id: 'gear-r1-driver', stage: 'R1', plane: 'P2', shaft: 'S', teeth: 20, moduleMm: 1.0, pitchDiameterMm: 20, role: 'driver', train: 'minute' },
  { id: 'gear-r1-driven', stage: 'R1', plane: 'P2', shaft: 'A', teeth: 40, moduleMm: 1.0, pitchDiameterMm: 40, role: 'driven', train: 'minute' },
  // Stage R2 (20:60, 3:1, CD=40mm) on P1: A(20T) -> B(60T)
  { id: 'gear-r2-driver', stage: 'R2', plane: 'P1', shaft: 'A', teeth: 20, moduleMm: 1.0, pitchDiameterMm: 20, role: 'driver', train: 'minute' },
  { id: 'gear-r2-driven', stage: 'R2', plane: 'P1', shaft: 'B', teeth: 60, moduleMm: 1.0, pitchDiameterMm: 60, role: 'driven', train: 'minute' },
  // Stage R3 (20:40, 2:1, CD=30mm) on P2: B(20T) -> D(40T)
  { id: 'gear-r3-driver', stage: 'R3', plane: 'P2', shaft: 'B', teeth: 20, moduleMm: 1.0, pitchDiameterMm: 20, role: 'driver', train: 'minute' },
  { id: 'gear-r3-driven', stage: 'R3', plane: 'P2', shaft: 'D', teeth: 40, moduleMm: 1.0, pitchDiameterMm: 40, role: 'driven', train: 'minute' },
  // Stage R4 (20:100, 5:1, CD=60mm) on P3: D(20T) -> M(100T)
  { id: 'gear-r4-driver', stage: 'R4', plane: 'P3', shaft: 'D', teeth: 20, moduleMm: 1.0, pitchDiameterMm: 20, role: 'driver', train: 'minute' },
  { id: 'gear-r4-driven', stage: 'R4', plane: 'P3', shaft: 'M', teeth: 100, moduleMm: 1.0, pitchDiameterMm: 100, role: 'driven', train: 'minute' },
  // Stage R5 (20:60, 3:1, CD=40mm) on P2: M(20T) -> E(60T)
  { id: 'gear-r5-driver', stage: 'R5', plane: 'P2', shaft: 'M', teeth: 20, moduleMm: 1.0, pitchDiameterMm: 20, role: 'driver', train: 'hour' },
  { id: 'gear-r5-driven', stage: 'R5', plane: 'P2', shaft: 'E', teeth: 60, moduleMm: 1.0, pitchDiameterMm: 60, role: 'driven', train: 'hour' },
  // Stage R6 (20:80, 4:1, CD=50mm) on P1: E(20T) -> H(80T)
  { id: 'gear-r6-driver', stage: 'R6', plane: 'P1', shaft: 'E', teeth: 20, moduleMm: 1.0, pitchDiameterMm: 20, role: 'driver', train: 'hour' },
  { id: 'gear-r6-driven', stage: 'R6', plane: 'P1', shaft: 'H', teeth: 80, moduleMm: 1.0, pitchDiameterMm: 80, role: 'driven', train: 'hour' },
];

export const REDUCTION_STAGES = [
  { stage: 'R1', plane: 'P2', from: 'S' as ShaftId, to: 'A' as ShaftId, z1: 20, z2: 40, ratio: 2, nominalCdMm: 30, train: '60:1 Minute' },
  { stage: 'R2', plane: 'P1', from: 'A' as ShaftId, to: 'B' as ShaftId, z1: 20, z2: 60, ratio: 3, nominalCdMm: 40, train: '60:1 Minute' },
  { stage: 'R3', plane: 'P2', from: 'B' as ShaftId, to: 'D' as ShaftId, z1: 20, z2: 40, ratio: 2, nominalCdMm: 30, train: '60:1 Minute' },
  { stage: 'R4', plane: 'P3', from: 'D' as ShaftId, to: 'M' as ShaftId, z1: 20, z2: 100, ratio: 5, nominalCdMm: 60, train: '60:1 Minute' },
  { stage: 'R5', plane: 'P2', from: 'M' as ShaftId, to: 'E' as ShaftId, z1: 20, z2: 60, ratio: 3, nominalCdMm: 40, train: '12:1 Hour' },
  { stage: 'R6', plane: 'P1', from: 'E' as ShaftId, to: 'H' as ShaftId, z1: 20, z2: 80, ratio: 4, nominalCdMm: 50, train: '12:1 Hour' },
] as const;

export const STANDOFF_POSITIONS_MM = [
  { id: 'standoff-ne', xMm: 96, yMm: 68 },
  { id: 'standoff-nw', xMm: -96, yMm: 68 },
  { id: 'standoff-sw', xMm: -96, yMm: -68 },
  { id: 'standoff-se', xMm: 96, yMm: -68 },
] as const;
