/**
 * Canonical simulation clock controller.
 * Keeps unwrapped simulation time independently from React renders.
 * R3F useFrame advances or reads this directly at 60fps without causing React rerenders.
 */

import { dateToClockSeconds } from './clockMath';

export interface CanonicalClockMutable {
  simulationSeconds: number;
  isPlaying: boolean;
  direction: 1 | -1;
  speedMultiplier: number;
  realTimeSync: boolean;
  eccentricity: number;
  microstepQuantize: boolean;
  microstepping: 16 | 32 | 64;
  powerFailed: boolean;
  rtcElapsedDuringOutageSec: number;
  catchingUp: boolean;
  catchUpTargetDeltaSec: number;
}

export const canonicalClock: CanonicalClockMutable = {
  simulationSeconds: dateToClockSeconds(new Date()),
  isPlaying: true,
  direction: 1,
  speedMultiplier: 1,
  realTimeSync: true,
  eccentricity: 0.4,
  microstepQuantize: false,
  microstepping: 64,
  powerFailed: false,
  rtcElapsedDuringOutageSec: 0,
  catchingUp: false,
  catchUpTargetDeltaSec: 0,
};

/**
 * Advance the canonical clock by dtSeconds (from requestAnimationFrame / useFrame).
 */
export function stepCanonicalClock(dtSeconds: number): number {
  const clampedDt = Math.min(Math.max(dtSeconds, 0), 0.1);

  if (canonicalClock.powerFailed) {
    // Mechanical stepper frozen, battery-backed DS3231 RTC keeps ticking
    canonicalClock.rtcElapsedDuringOutageSec += clampedDt;
    return canonicalClock.simulationSeconds;
  }

  if (canonicalClock.catchingUp) {
    // Accelerated single-motor catch-up to recover RTC delta
    const catchUpRate = 60; // 60x mechanical catch-up speed
    const step = clampedDt * catchUpRate;
    if (step >= canonicalClock.catchUpTargetDeltaSec) {
      canonicalClock.simulationSeconds += canonicalClock.catchUpTargetDeltaSec;
      canonicalClock.catchUpTargetDeltaSec = 0;
      canonicalClock.catchingUp = false;
    } else {
      canonicalClock.simulationSeconds += step;
      canonicalClock.catchUpTargetDeltaSec -= step;
    }
    return canonicalClock.simulationSeconds;
  }

  if (!canonicalClock.isPlaying) {
    return canonicalClock.simulationSeconds;
  }

  if (canonicalClock.realTimeSync && canonicalClock.speedMultiplier === 1 && canonicalClock.direction === 1) {
    // Keep exact alignment with wall clock without sudden jumps on normal 1x forward
    const nowSec = dateToClockSeconds(new Date());
    // Maintain revolution continuity near 12h wrap
    const prevMod = ((canonicalClock.simulationSeconds % 43200) + 43200) % 43200;
    let delta = nowSec - prevMod;
    if (delta < -21600) delta += 43200;
    if (delta > 21600) delta -= 43200;
    canonicalClock.simulationSeconds += delta;
  } else {
    canonicalClock.simulationSeconds +=
      clampedDt * canonicalClock.speedMultiplier * canonicalClock.direction;
  }

  return canonicalClock.simulationSeconds;
}
