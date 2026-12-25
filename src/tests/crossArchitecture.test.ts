import { describe, it, expect } from 'vitest';
import { computeFullTransmission } from '../simulation/transmission';
import { computeHybridTransmission } from '../simulation/hybridTransmission';
import { computeOpenHeartEnvelope } from '../simulation/openHeartEnvelope';
import { ARCHITECTURE_LIST } from '../architectures/architectureRegistry';

describe('Cross-Architecture Kinematic & Hybrid Open-Heart Verification', () => {
  it('produces identical ideal hour, minute, and second output hand angles across Option A and Option B', () => {
    const testTimes = [0, 13.7, 30, 44.2, 1875, 10800, 21600, 34912.5];
    const eccentricities = [0, 0.2, 0.4, 0.5];

    for (const e of eccentricities) {
      for (const t of testTimes) {
        const a = computeFullTransmission(t, e);
        const b = computeHybridTransmission(t, e, -22);

        expect(b.coaxialOutputAnglesRad.secondRod).toBeCloseTo(
          a.coaxialOutputAnglesRad.secondRod,
          10
        );
        expect(b.coaxialOutputAnglesRad.minuteTube).toBeCloseTo(
          a.coaxialOutputAnglesRad.minuteTube,
          10
        );
        expect(b.coaxialOutputAnglesRad.hourTube).toBeCloseTo(
          a.coaxialOutputAnglesRad.hourTube,
          10
        );
      }
    }
  });

  it('preserves exact dilated seconds angle and velocity ratio regardless of Open-Heart placement alphaDeg', () => {
    const placements = [-158, -90, -22, 0, 45, 135, 180];
    const testTimes = [0, 15, 22.5, 30, 47.8];
    for (const t of testTimes) {
      const ref = computeHybridTransmission(t, 0.4, -22);
      for (const alpha of placements) {
        const alt = computeHybridTransmission(t, 0.4, alpha);
        expect(alt.coaxialOutputAnglesRad.secondRod).toBeCloseTo(
          ref.coaxialOutputAnglesRad.secondRod,
          10
        );
        expect(alt.ellipticalSecondPair.velocityRatio).toBeCloseTo(
          ref.ellipticalSecondPair.velocityRatio,
          10
        );
        expect(alt.ellipticalSecondPair.pitchRadiusSumMm).toBeCloseTo(
          alt.ellipticalSecondPair.params.centreDistanceMm,
          8
        );
      }
    }
  });

  it('verifies Option B motor-to-output circular gear ratios for Hour and Minute axes', () => {
    const t = 4123.5;
    const e = 0.4;
    const b = computeHybridTransmission(t, e, -22);
    expect(b.motors.secondsConstantRpm).toBe(1);
    expect(b.motors.minuteMotorAngleRad).toBeCloseTo(-3 * b.coaxialOutputAnglesRad.minuteTube, 10);
    expect(b.motors.hourMotorAngleRad).toBeCloseTo(-4 * b.coaxialOutputAnglesRad.hourTube, 10);
  });

  it('computes 360-deg swept envelope and confirms default lower-right aperture fits within Ø242 visible opening', () => {
    const env = computeOpenHeartEnvelope({
      alphaDeg: -22,
      shape: 'double-lobed',
      exhibitionLevel: 'full',
      marginMm: 2.5,
      eccentricity: 0.4,
    });
    expect(env.sweptUnionPolygon.length).toBeGreaterThan(24);
    expect(env.aperturePolygon.length).toBeGreaterThan(24);
    expect(env.maxSweptRadiusMm).toBeGreaterThan(44);
    expect(env.fitsInsideVisibleDial).toBe(true);
  });

  it('exposes exactly Option A and Option B in active ARCHITECTURE_LIST with distinct hardware specs', () => {
    expect(ARCHITECTURE_LIST.map((arch) => arch.id)).toEqual(['A', 'B']);
    const [a, b] = ARCHITECTURE_LIST;
    expect(a.ellipticalGearCount).toBe(6);
    expect(b.ellipticalGearCount).toBe(2);
    expect(a.motorAxisCount).toBe(1);
    expect(b.motorAxisCount).toBe(3);
    expect(b.components.filter((comp) => comp.id.startsWith('elliptical-')).length).toBe(2);
  });
});
