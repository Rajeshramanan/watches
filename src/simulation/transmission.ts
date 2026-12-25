/**
 * Complete canonical mechanical transmission state derived from a single simulation time t.
 * Single-motor architecture:
 *   Motor (1 RPM CCW) --GT2 1:1--> Shaft S (+1 RPM CCW)
 *   Minute reduction (60:1):  R1 (2:1) -> A -> R2 (3:1) -> B -> R3 (2:1) -> D -> R4 (5:1) -> M (+1/60 RPM CCW)
 *   Hour reduction (12:1):    R5 (3:1) -> E -> R6 (4:1) -> H (+1/720 RPM CCW)
 *   Elliptical transmissions: S->C (second), M->C (minute), H->C (hour), each reversing CCW -> CW.
 */

import { SHAFT_COORDINATES, ShaftId } from '../data/assemblyCoordinates';
import { computeClockKinematics, ClockKinematicState, TWO_PI } from './clockMath';
import { computeEllipticalPairKinematics, EllipticalPairKinematics } from './gearKinematics';

export interface ShaftKinematicState {
  id: ShaftId;
  rpm: number; // Signed RPM (+ = CCW from front, - = CW from front)
  angleRad: number; // Unwrapped Z rotation angle (rad)
  direction: 'CCW' | 'CW';
}

export interface FullTransmissionState {
  clock: ClockKinematicState;
  shafts: Record<ShaftId, ShaftKinematicState>;
  ellipticalPairs: {
    second: EllipticalPairKinematics;
    minute: EllipticalPairKinematics;
    hour: EllipticalPairKinematics;
  };
  /** Unwrapped Z-rotations for the three concentric output hands/tubes (CW negative around +Z). */
  coaxialOutputAnglesRad: {
    secondRod: number;
    minuteTube: number;
    hourTube: number;
  };
}

function lineAngle(from: ShaftId, to: ShaftId): number {
  const a = SHAFT_COORDINATES[from];
  const b = SHAFT_COORDINATES[to];
  return Math.atan2(b.yMm - a.yMm, b.xMm - a.xMm);
}

const BETA_S_TO_C = lineAngle('S', 'C'); // pi
const BETA_M_TO_C = lineAngle('M', 'C'); // -pi/2
const BETA_H_TO_C = lineAngle('H', 'C'); // 0

/**
 * Compute all mechanical shafts, gears, pulleys, and coaxial outputs
 * from a single canonical simulation time (seconds since 12:00).
 */
export function computeFullTransmission(
  simulationSeconds: number,
  eccentricity: number
): FullTransmissionState {
  const clock = computeClockKinematics(simulationSeconds, eccentricity);

  // Seconds input angle phiSecond = 2*pi * t / 60 (1 revolution per 60 s = 1 RPM).
  const phiS = clock.second.normalAngleRad;

  // Exact shaft RPMs (signed: + is CCW from front, - is CW from front)
  const rpmMotor = 1;
  const rpmS = 1;
  const rpmA = -1 / 2; // R1: 20:40
  const rpmB = 1 / 6; // R2: 20:60
  const rpmD = -1 / 12; // R3: 20:40
  const rpmM = 1 / 60; // R4: 20:100 -> 60:1 total
  const rpmE = -1 / 180; // R5: 20:60
  const rpmH = 1 / 720; // R6: 20:80 -> 12:1 from M, 720:1 total

  // Unwrapped shaft angles directly proportional to phiS (1:1 with motor)
  const angleMotor = phiS;
  const angleS = phiS;
  const angleA = -phiS / 2;
  const angleB = phiS / 6;
  const angleD = -phiS / 12;
  const angleM = phiS / 60;
  const angleE = -phiS / 180;
  const angleH = phiS / 720;

  const secondPair = computeEllipticalPairKinematics({
    phiRad: clock.second.normalAngleRad,
    eccentricity,
    lineOfCentresAngleRad: BETA_S_TO_C,
  });

  const minutePair = computeEllipticalPairKinematics({
    phiRad: clock.minute.normalAngleRad,
    eccentricity,
    lineOfCentresAngleRad: BETA_M_TO_C,
  });

  const hourPair = computeEllipticalPairKinematics({
    phiRad: clock.hour.normalAngleRad,
    eccentricity,
    lineOfCentresAngleRad: BETA_H_TO_C,
  });

  // Output hands rotate clockwise around +Z (negative rotation.z)
  const secondOutputZ = -clock.second.dilatedAngleRad;
  const minuteOutputZ = -clock.minute.dilatedAngleRad;
  const hourOutputZ = -clock.hour.dilatedAngleRad;

  const shafts: Record<ShaftId, ShaftKinematicState> = {
    C: {
      id: 'C',
      rpm: 0, // Coaxial housing holds 3 independent output shafts
      angleRad: 0,
      direction: 'CW',
    },
    MOTOR: { id: 'MOTOR', rpm: rpmMotor, angleRad: angleMotor, direction: 'CCW' },
    S: { id: 'S', rpm: rpmS, angleRad: angleS, direction: 'CCW' },
    A: { id: 'A', rpm: rpmA, angleRad: angleA, direction: 'CW' },
    B: { id: 'B', rpm: rpmB, angleRad: angleB, direction: 'CCW' },
    D: { id: 'D', rpm: rpmD, angleRad: angleD, direction: 'CW' },
    M: { id: 'M', rpm: rpmM, angleRad: angleM, direction: 'CCW' },
    E: { id: 'E', rpm: rpmE, angleRad: angleE, direction: 'CW' },
    H: { id: 'H', rpm: rpmH, angleRad: angleH, direction: 'CCW' },
  };

  return {
    clock,
    shafts,
    ellipticalPairs: {
      second: secondPair,
      minute: minutePair,
      hour: hourPair,
    },
    coaxialOutputAnglesRad: {
      secondRod: secondOutputZ,
      minuteTube: minuteOutputZ,
      hourTube: hourOutputZ,
    },
  };
}

/**
 * Helper to verify centre distances of all round stages in assembly coordinates.
 */
export function computeActualStageCentreDistance(from: ShaftId, to: ShaftId): number {
  const a = SHAFT_COORDINATES[from];
  const b = SHAFT_COORDINATES[to];
  return Math.hypot(b.xMm - a.xMm, b.yMm - a.yMm);
}

export function wrapAngleZeroToTwoPi(rad: number): number {
  const m = rad % TWO_PI;
  return m < 0 ? m + TWO_PI : m;
}
