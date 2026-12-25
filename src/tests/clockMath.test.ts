import { describe, it, expect } from 'vitest';
import {
  computeClockKinematics,
  computeDialMarkers,
  computeDialTicks,
  degToRad,
  instantaneousSpeedRatio,
  inverseTransformAngleRad,
  radToDeg,
  speedRatioExtrema,
  transformAngleRad,
  TWO_PI,
  SECONDS_PER_12_HOURS,
} from '../simulation/clockMath';
import { REFERENCE_MARKER_ANGLES_DEG } from '../data/clockSpecifications';

describe('Time Dilation Clock Mathematics', () => {
  it('produces normal linear clock motion when eccentricity e = 0', () => {
    for (let deg = 0; deg <= 720; deg += 15) {
      const rad = degToRad(deg);
      expect(transformAngleRad(rad, 0)).toBeCloseTo(rad, 12);
      expect(instantaneousSpeedRatio(rad, 0)).toBeCloseTo(1, 12);
    }

    const ticks = computeDialTicks(0);
    expect(ticks).toHaveLength(60);
    ticks.forEach((tick, i) => {
      expect(tick.dilatedAngleDeg).toBeCloseTo(i * 6, 10);
    });
  });

  it('matches all 12 exact reference marker angles at e = 0.40', () => {
    const markers = computeDialMarkers(0.4);
    expect(markers).toHaveLength(12);
    markers.forEach((m, idx) => {
      const ref = REFERENCE_MARKER_ANGLES_DEG[idx];
      expect(m.marker).toBe(ref.marker);
      expect(m.dilatedAngleDeg).toBeCloseTo(ref.angleDeg, 5);
    });
  });

  it('computes all 60 tick marks monotonically according to the governing formula', () => {
    const ticks = computeDialTicks(0.4);
    expect(ticks).toHaveLength(60);
    expect(ticks[0].dilatedAngleDeg).toBeCloseTo(0, 10);
    expect(ticks[30].dilatedAngleDeg).toBeCloseTo(180, 10);
    for (let i = 1; i < ticks.length; i++) {
      expect(ticks[i].dilatedAngleDeg).toBeGreaterThan(ticks[i - 1].dilatedAngleDeg);
    }
    // Symmetry about vertical 12-6 axis
    for (let i = 1; i < 30; i++) {
      expect(ticks[i].dilatedAngleDeg + ticks[60 - i].dilatedAngleDeg).toBeCloseTo(360, 8);
    }
  });

  it('verifies exact min, max, and contrast velocity ratios at e = 0.40', () => {
    const extrema = speedRatioExtrema(0.4);
    expect(extrema.minRatio).toBeCloseTo(0.4285714286, 9);
    expect(extrema.maxRatio).toBeCloseTo(2.3333333333, 9);
    expect(extrema.contrast).toBeCloseTo(5.4444444444, 9);

    expect(instantaneousSpeedRatio(0, 0.4)).toBeCloseTo(extrema.minRatio, 10);
    expect(instantaneousSpeedRatio(Math.PI, 0.4)).toBeCloseTo(extrema.maxRatio, 10);
  });

  it('maintains 12-hour periodicity and continuous unwrapped rotation across 360-degree boundaries', () => {
    const e = 0.4;
    // Across 2*pi boundary
    let prev = -Infinity;
    for (let deg = 350; deg <= 370; deg += 0.25) {
      const theta = transformAngleRad(degToRad(deg), e);
      expect(theta).toBeGreaterThan(prev);
      prev = theta;
    }
    expect(radToDeg(transformAngleRad(TWO_PI, e))).toBeCloseTo(360, 10);
    expect(radToDeg(transformAngleRad(TWO_PI * 3, e))).toBeCloseTo(1080, 10);

    // 12-hour periodicity for all three hands
    const t0 = 4123.45;
    const k0 = computeClockKinematics(t0, e);
    const k1 = computeClockKinematics(t0 + SECONDS_PER_12_HOURS, e);
    expect(k1.hour.dilatedAngleDeg).toBeCloseTo(k0.hour.dilatedAngleDeg, 8);
    expect(k1.minute.dilatedAngleDeg).toBeCloseTo(k0.minute.dilatedAngleDeg, 8);
    expect(k1.second.dilatedAngleDeg).toBeCloseTo(k0.second.dilatedAngleDeg, 8);
  });

  it('maintains monotonic clockwise hand movement and independent hand ratios', () => {
    const e = 0.4;
    let prevHour = -Infinity;
    let prevMinute = -Infinity;
    let prevSecond = -Infinity;

    for (let t = 0; t <= 4000; t += 17.5) {
      const k = computeClockKinematics(t, e);
      expect(k.hour.dilatedAngleRad).toBeGreaterThan(prevHour);
      expect(k.minute.dilatedAngleRad).toBeGreaterThan(prevMinute);
      expect(k.second.dilatedAngleRad).toBeGreaterThan(prevSecond);
      prevHour = k.hour.dilatedAngleRad;
      prevMinute = k.minute.dilatedAngleRad;
      prevSecond = k.second.dilatedAngleRad;
    }

    // At t = 30s: second hand at 6 o'clock (180 deg, ratio 2.3333),
    // minute hand at 3 deg (near 12 o'clock, ratio ~0.429),
    // hour hand at 0.25 deg (near 12 o'clock, ratio ~0.429)
    const k30 = computeClockKinematics(30, e);
    expect(k30.second.dilatedAngleDeg).toBeCloseTo(180, 8);
    expect(k30.second.speedRatio).toBeCloseTo(7 / 3, 8);
    expect(k30.minute.speedRatio).toBeLessThan(0.435);
    expect(k30.hour.speedRatio).toBeLessThan(0.43);

    // Inverse transform round-trip
    for (let deg = 5; deg < 355; deg += 25) {
      const phi = degToRad(deg);
      const theta = transformAngleRad(phi, e);
      expect(inverseTransformAngleRad(theta, e)).toBeCloseTo(phi, 10);
    }
  });
});
