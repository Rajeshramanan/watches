/**
 * Centralized Time Dilation mathematics.
 * All internal angles are in radians (clockwise positive for dial positions, 0 = 12 o'clock).
 * Pure TypeScript — zero UI or 3D framework dependencies.
 */

export const TWO_PI = Math.PI * 2;
export const SECONDS_PER_MINUTE = 60;
export const SECONDS_PER_HOUR = 3600;
export const SECONDS_PER_12_HOURS = 43200;

export function degToRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

export function radToDeg(rad: number): number {
  return (rad * 180) / Math.PI;
}

/**
 * Normalize angle to [0, 360) degrees.
 */
export function normalizeDegrees(deg: number): number {
  const mod = deg % 360;
  return mod < 0 ? mod + 360 : mod === 0 ? 0 : mod;
}

/**
 * Normalize angle to [0, 2*pi) radians.
 */
export function normalizeRadians(rad: number): number {
  const mod = rad % TWO_PI;
  return mod < 0 ? mod + TWO_PI : mod === 0 ? 0 : mod;
}

/**
 * Transformation coefficient k = (1 - e) / (1 + e).
 */
export function dilationCoefficient(eccentricity: number): number {
  return (1 - eccentricity) / (1 + eccentricity);
}

/**
 * Quadrant-safe, unwrapped time-dilation angle mapping.
 *
 * Maps normal input angle phi (radians, continuous/unwrapped) -> dilated output angle theta (radians, continuous/unwrapped):
 *   theta = 2 * atan2(k * sin(phi / 2), cos(phi / 2))
 *
 * By decomposing phi = n * 2*pi + phiMod where phiMod in [0, 2*pi),
 * theta increases monotonically without discontinuity across 360-degree boundaries.
 */
export function transformAngleRad(phiRad: number, eccentricity: number): number {
  if (Math.abs(eccentricity) < 1e-12) {
    return phiRad;
  }
  const k = dilationCoefficient(eccentricity);
  const revs = Math.floor(phiRad / TWO_PI);
  const phiMod = phiRad - revs * TWO_PI;

  if (phiMod < 1e-14) {
    return revs * TWO_PI;
  }
  if (TWO_PI - phiMod < 1e-14) {
    return (revs + 1) * TWO_PI;
  }

  const half = phiMod * 0.5;
  const thetaMod = 2 * Math.atan2(k * Math.sin(half), Math.cos(half));
  return revs * TWO_PI + thetaMod;
}

/**
 * Inverse mapping: given dilated dial angle theta (radians), recover normal input angle phi (radians).
 * Since tan(theta/2) = k * tan(phi/2), tan(phi/2) = (1/k) * tan(theta/2).
 */
export function inverseTransformAngleRad(thetaRad: number, eccentricity: number): number {
  if (Math.abs(eccentricity) < 1e-12) {
    return thetaRad;
  }
  const invK = 1 / dilationCoefficient(eccentricity);
  const revs = Math.floor(thetaRad / TWO_PI);
  const thetaMod = thetaRad - revs * TWO_PI;

  if (thetaMod < 1e-14) return revs * TWO_PI;
  if (TWO_PI - thetaMod < 1e-14) return (revs + 1) * TWO_PI;

  const half = thetaMod * 0.5;
  const phiMod = 2 * Math.atan2(invK * Math.sin(half), Math.cos(half));
  return revs * TWO_PI + phiMod;
}

/**
 * Instantaneous angular speed ratio d(theta)/d(phi):
 *   ratio = (1 - e^2) / (1 + e^2 + 2 * e * cos(phi))
 */
export function instantaneousSpeedRatio(phiRad: number, eccentricity: number): number {
  const e2 = eccentricity * eccentricity;
  return (1 - e2) / (1 + e2 + 2 * eccentricity * Math.cos(phiRad));
}

/**
 * Theoretical minimum, maximum, and contrast of the instantaneous speed ratio.
 */
export function speedRatioExtrema(eccentricity: number): {
  minRatio: number;
  maxRatio: number;
  contrast: number;
} {
  const minRatio = (1 - eccentricity) / (1 + eccentricity);
  const maxRatio = (1 + eccentricity) / (1 - eccentricity);
  return {
    minRatio,
    maxRatio,
    contrast: maxRatio / minRatio,
  };
}

export interface DialMarkerPosition {
  marker: number; // 12, 1..11
  label: string;
  normalAngleDeg: number;
  dilatedAngleDeg: number;
  dilatedAngleRad: number;
  speedRatioAtMarker: number;
}

/**
 * Compute all 12 hour marker positions for any eccentricity.
 */
export function computeDialMarkers(eccentricity: number): DialMarkerPosition[] {
  const markers: DialMarkerPosition[] = [];
  for (let i = 0; i < 12; i++) {
    const normalDeg = i * 30;
    const normalRad = degToRad(normalDeg);
    const dilatedRad = transformAngleRad(normalRad, eccentricity);
    const dilatedDeg = normalizeDegrees(radToDeg(dilatedRad));
    const marker = i === 0 ? 12 : i;
    markers.push({
      marker,
      label: String(marker),
      normalAngleDeg: normalDeg,
      dilatedAngleDeg: dilatedDeg,
      dilatedAngleRad: dilatedRad,
      speedRatioAtMarker: instantaneousSpeedRatio(normalRad, eccentricity),
    });
  }
  return markers;
}

export interface DialTickMark {
  index: number; // 0..59
  isMajorHour: boolean;
  normalAngleDeg: number;
  dilatedAngleDeg: number;
  dilatedAngleRad: number;
  speedRatio: number;
}

/**
 * Compute all 60 minute/second tick marks using the exact same governing transformation.
 */
export function computeDialTicks(eccentricity: number): DialTickMark[] {
  const ticks: DialTickMark[] = [];
  for (let i = 0; i < 60; i++) {
    const normalDeg = i * 6;
    const normalRad = degToRad(normalDeg);
    const dilatedRad = transformAngleRad(normalRad, eccentricity);
    ticks.push({
      index: i,
      isMajorHour: i % 5 === 0,
      normalAngleDeg: normalDeg,
      dilatedAngleDeg: normalizeDegrees(radToDeg(dilatedRad)),
      dilatedAngleRad: dilatedRad,
      speedRatio: instantaneousSpeedRatio(normalRad, eccentricity),
    });
  }
  return ticks;
}

export interface HandKinematicsState {
  normalAngleRad: number; // unwrapped input angle phi
  normalAngleDeg: number; // wrapped [0, 360)
  dilatedAngleRad: number; // unwrapped output angle theta
  dilatedAngleDeg: number; // wrapped [0, 360)
  speedRatio: number;
  inputRpm: number;
  instantaneousOutputRpm: number;
}

export interface ClockKinematicState {
  simulationSeconds: number;
  eccentricity: number;
  hour: HandKinematicsState;
  minute: HandKinematicsState;
  second: HandKinematicsState;
}

/**
 * Map continuous simulation time (seconds since 12:00:00, unwrapped)
 * independently to all three hands through their dedicated elliptical transmissions.
 */
export function computeClockKinematics(
  simulationSeconds: number,
  eccentricity: number
): ClockKinematicState {
  const phiHour = (TWO_PI * simulationSeconds) / SECONDS_PER_12_HOURS;
  const phiMinute = (TWO_PI * simulationSeconds) / SECONDS_PER_HOUR;
  const phiSecond = (TWO_PI * simulationSeconds) / SECONDS_PER_MINUTE;

  const thetaHour = transformAngleRad(phiHour, eccentricity);
  const thetaMinute = transformAngleRad(phiMinute, eccentricity);
  const thetaSecond = transformAngleRad(phiSecond, eccentricity);

  const ratioHour = instantaneousSpeedRatio(phiHour, eccentricity);
  const ratioMinute = instantaneousSpeedRatio(phiMinute, eccentricity);
  const ratioSecond = instantaneousSpeedRatio(phiSecond, eccentricity);

  return {
    simulationSeconds,
    eccentricity,
    hour: {
      normalAngleRad: phiHour,
      normalAngleDeg: normalizeDegrees(radToDeg(phiHour)),
      dilatedAngleRad: thetaHour,
      dilatedAngleDeg: normalizeDegrees(radToDeg(thetaHour)),
      speedRatio: ratioHour,
      inputRpm: 1 / 720,
      instantaneousOutputRpm: (1 / 720) * ratioHour,
    },
    minute: {
      normalAngleRad: phiMinute,
      normalAngleDeg: normalizeDegrees(radToDeg(phiMinute)),
      dilatedAngleRad: thetaMinute,
      dilatedAngleDeg: normalizeDegrees(radToDeg(thetaMinute)),
      speedRatio: ratioMinute,
      inputRpm: 1 / 60,
      instantaneousOutputRpm: (1 / 60) * ratioMinute,
    },
    second: {
      normalAngleRad: phiSecond,
      normalAngleDeg: normalizeDegrees(radToDeg(phiSecond)),
      dilatedAngleRad: thetaSecond,
      dilatedAngleDeg: normalizeDegrees(radToDeg(thetaSecond)),
      speedRatio: ratioSecond,
      inputRpm: 1,
      instantaneousOutputRpm: 1 * ratioSecond,
    },
  };
}

/**
 * Format continuous seconds as HH:MM:SS.d (12-hour clock display).
 */
export function formatClockTime(simulationSeconds: number, includeTenths = false): string {
  const wrapped = ((simulationSeconds % SECONDS_PER_12_HOURS) + SECONDS_PER_12_HOURS) % SECONDS_PER_12_HOURS;
  const totalSec = Math.floor(wrapped);
  const tenths = Math.floor((wrapped - totalSec) * 10);
  const rawHours = Math.floor(totalSec / 3600);
  const hours = rawHours === 0 ? 12 : rawHours;
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  const base = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  return includeTenths ? `${base}.${tenths}` : base;
}

/**
 * Convert Date to continuous seconds since 12:00 (0 .. 43200).
 */
export function dateToClockSeconds(date: Date): number {
  const h = date.getHours() % 12;
  const m = date.getMinutes();
  const s = date.getSeconds();
  const ms = date.getMilliseconds();
  return h * 3600 + m * 60 + s + ms / 1000;
}
