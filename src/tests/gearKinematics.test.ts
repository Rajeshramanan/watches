import { describe, it, expect } from 'vitest';
import {
  arcLengthFromZeroToPsi,
  computeEllipticalGearParams,
} from '../simulation/ellipseMath';
import { computeEllipticalPairKinematics } from '../simulation/gearKinematics';
import {
  computeActualStageCentreDistance,
  computeFullTransmission,
} from '../simulation/transmission';
import { BASELINE_ELLIPSE_GEAR_SPECS } from '../data/clockSpecifications';
import { REDUCTION_STAGES } from '../data/assemblyCoordinates';
import { computeMotorTelemetry } from '../simulation/motorModel';
import { computeRequiredCounterweightMass } from '../simulation/counterbalance';

describe('Elliptical Gear & Transmission Kinematics', () => {
  it('computes exact baseline elliptical gear pitch dimensions at e=0.40, N=40, m=1.5', () => {
    const p = computeEllipticalGearParams({
      eccentricity: 0.4,
      toothCount: 40,
      moduleMm: 1.5,
    });

    expect(p.majorSemiAxisMm).toBeCloseTo(BASELINE_ELLIPSE_GEAR_SPECS.refMajorSemiAxisMm, 7);
    expect(p.minorSemiAxisMm).toBeCloseTo(BASELINE_ELLIPSE_GEAR_SPECS.refMinorSemiAxisMm, 7);
    expect(p.focalOffsetMm).toBeCloseTo(BASELINE_ELLIPSE_GEAR_SPECS.refFocalOffsetMm, 7);
    expect(p.centreDistanceMm).toBeCloseTo(BASELINE_ELLIPSE_GEAR_SPECS.refCentreDistanceMm, 7);
    expect(p.minFocalRadiusMm).toBeCloseTo(BASELINE_ELLIPSE_GEAR_SPECS.refMinFocalRadiusMm, 7);
    expect(p.maxFocalRadiusMm).toBeCloseTo(BASELINE_ELLIPSE_GEAR_SPECS.refMaxFocalRadiusMm, 7);
    expect(p.circularPitchMm).toBeCloseTo(BASELINE_ELLIPSE_GEAR_SPECS.refCircularPitchMm, 8);
    expect(4 * p.majorSemiAxisMm * p.ellipticIntegralE).toBeCloseTo(
      p.toothCount * Math.PI * p.moduleMm,
      9
    );
  });

  it('maintains constant pitch radius sum r_in + r_out === 2a and equal rolling arc length over a full revolution', () => {
    const e = 0.4;
    for (let deg = 0; deg < 360; deg += 5) {
      const phi = (deg * Math.PI) / 180;
      const pair = computeEllipticalPairKinematics({ phiRad: phi, eccentricity: e });
      expect(pair.pitchRadiusSumMm).toBeCloseTo(pair.params.centreDistanceMm, 9);

      // Verify equal pitch-curve arc length traversed on input and output gears
      const sIn = Math.abs(arcLengthFromZeroToPsi(-phi, pair.params.majorSemiAxisMm, e));
      const sOut = Math.abs(
        arcLengthFromZeroToPsi(Math.PI + pair.thetaRad, pair.params.majorSemiAxisMm, e) -
          arcLengthFromZeroToPsi(Math.PI, pair.params.majorSemiAxisMm, e)
      );
      expect(sIn).toBeCloseTo(sOut, 5);
    }
  });

  it('enforces exact 1:60:720 mechanical input shaft ratios and CCW->CW hand reversal', () => {
    const state = computeFullTransmission(120, 0.4);
    expect(state.shafts.MOTOR.rpm).toBeCloseTo(1, 10);
    expect(state.shafts.S.rpm).toBeCloseTo(1, 10);
    expect(state.shafts.M.rpm).toBeCloseTo(1 / 60, 10);
    expect(state.shafts.H.rpm).toBeCloseTo(1 / 720, 10);

    // Input shafts S, M, H all rotate CCW (+), outputs rotate CW (-)
    expect(state.shafts.S.direction).toBe('CCW');
    expect(state.shafts.M.direction).toBe('CCW');
    expect(state.shafts.H.direction).toBe('CCW');
    expect(state.coaxialOutputAnglesRad.secondRod).toBeLessThan(0);
    expect(state.coaxialOutputAnglesRad.minuteTube).toBeLessThan(0);
    expect(state.coaxialOutputAnglesRad.hourTube).toBeLessThan(0);

    // Identical state independent of viewport/camera changes
    const stateAgain = computeFullTransmission(120, 0.4);
    expect(stateAgain.coaxialOutputAnglesRad).toEqual(state.coaxialOutputAnglesRad);
  });

  it('verifies nominal stage centre distances across shaft coordinate layout', () => {
    for (const stage of REDUCTION_STAGES) {
      const actualCd = computeActualStageCentreDistance(stage.from, stage.to);
      expect(actualCd).toBeCloseTo(stage.nominalCdMm, 2);
    }
  });

  it('verifies microstepping frequency and counterbalance calculations', () => {
    const telemetry = computeMotorTelemetry(64, 1);
    expect(telemetry.microstepsPerRev).toBe(12800);
    expect(telemetry.stepPulseFrequencyHz).toBeCloseTo(213.333333, 5);

    const cwMass = computeRequiredCounterweightMass(12, 50, 100, 25);
    expect(cwMass).toBeCloseTo((12 * 50 - 100) / 25, 10);
  });
});
