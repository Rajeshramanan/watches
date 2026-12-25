/**
 * Counterbalance static moment physics calculator for hands and focus-pivoted elliptical gears.
 * Illustrative static gravitational model (not a full rigid-body dynamic FEA simulation).
 */

const GRAVITY_MM_S2 = 9806.65; // 9.80665 m/s^2 in mm/s^2

export interface HandCounterbalanceInput {
  forwardMassG: number;
  forwardCGRadiusMm: number;
  existingTailMomentGMm: number;
  counterweightRadiusMm: number;
  counterweightMassG: number;
  handAngleRad: number; // 0 = 12 o'clock (pointing +Y, up)
  clockTiltDeg?: number; // 90 deg = vertical wall clock, 0 = flat horizontal on table
}

export interface HandCounterbalanceResult {
  requiredCounterweightMassG: number;
  forwardMomentGMm: number;
  rearMomentGMm: number;
  netResidualMomentGMm: number;
  gravitationalTorqueMNm: number; // millinewton-meters (mN·m)
  imbalanceDirection: 'FORWARD_HEAVY' | 'REAR_HEAVY' | 'BALANCED';
  isBalanced: boolean;
}

/**
 * counterweightMass = (forwardMass * forwardCGRadius - existingTailMoment) / counterweightRadius
 */
export function computeRequiredCounterweightMass(
  forwardMassG: number,
  forwardCGRadiusMm: number,
  existingTailMomentGMm: number,
  counterweightRadiusMm: number
): number {
  if (counterweightRadiusMm <= 0) return 0;
  const net = forwardMassG * forwardCGRadiusMm - existingTailMomentGMm;
  return Math.max(0, net / counterweightRadiusMm);
}

export function evaluateHandBalance(input: HandCounterbalanceInput): HandCounterbalanceResult {
  const requiredCounterweightMassG = computeRequiredCounterweightMass(
    input.forwardMassG,
    input.forwardCGRadiusMm,
    input.existingTailMomentGMm,
    input.counterweightRadiusMm
  );

  const forwardMomentGMm = input.forwardMassG * input.forwardCGRadiusMm;
  const rearMomentGMm =
    input.existingTailMomentGMm + input.counterweightMassG * input.counterweightRadiusMm;
  const netResidualMomentGMm = forwardMomentGMm - rearMomentGMm;

  const tiltRad = ((input.clockTiltDeg ?? 90) * Math.PI) / 180;
  const effectiveGravityScale = Math.sin(tiltRad);
  // Torque in N·m = (moment in g·mm * 1e-6 kg·m) * g * sin(handAngle) * sin(tilt)
  // Wait: g·mm * (m/s^2) -> 1 g·mm = 1e-6 kg·m; * 9.80665 m/s^2 = 9.80665e-6 N·m = 9.80665e-3 mN·m
  const torqueNm =
    netResidualMomentGMm *
    1e-6 *
    9.80665 *
    Math.sin(input.handAngleRad) *
    effectiveGravityScale;
  const gravitationalTorqueMNm = torqueNm * 1000;

  let imbalanceDirection: HandCounterbalanceResult['imbalanceDirection'] = 'BALANCED';
  if (netResidualMomentGMm > 5) imbalanceDirection = 'FORWARD_HEAVY';
  else if (netResidualMomentGMm < -5) imbalanceDirection = 'REAR_HEAVY';

  return {
    requiredCounterweightMassG,
    forwardMomentGMm,
    rearMomentGMm,
    netResidualMomentGMm,
    gravitationalTorqueMNm,
    imbalanceDirection,
    isBalanced: Math.abs(netResidualMomentGMm) <= 5,
  };
}

export interface GearBalanceInput {
  gearBodyMassG: number;
  focalOffsetMm: number; // distance c from shaft focus to geometric center
  pocketReliefMassG: number; // negative mass removed at (-c - pocketOffset)
  pocketOffsetFromCenterMm: number; // towards long end (-X)
  brassWeightMassG: number;
  brassWeightRadiusMm: number; // placed toward short end (+X) to offset center at (-c, 0)
  gearAngleRad: number;
}

export interface GearBalanceResult {
  rawUnbalancedMomentGMm: number;
  pocketCorrectionGMm: number;
  brassCorrectionGMm: number;
  netResidualMomentGMm: number;
  effectiveCenterOfMassXMm: number;
  gravitationalTorqueMNm: number;
  requiredBrassMassForZeroMomentG: number;
}

/**
 * Evaluate static balance of a focus-pivoted elliptical gear.
 * Geometric center is at (-focalOffsetMm, 0) relative to shaft pivot (0, 0).
 */
export function evaluateGearBalance(input: GearBalanceInput): GearBalanceResult {
  // Moment about pivot (positive = toward +X short end, negative = toward -X long end)
  const rawMoment = -input.gearBodyMassG * input.focalOffsetMm;
  // Removing mass on the long (-X) side adds positive moment toward +X
  const pocketX = -(input.focalOffsetMm + input.pocketOffsetFromCenterMm);
  const pocketCorrectionGMm = -(-input.pocketReliefMassG * pocketX); // removing negative-side mass reduces negative moment
  const brassCorrectionGMm = input.brassWeightMassG * input.brassWeightRadiusMm;

  const netResidualMomentGMm = rawMoment + pocketCorrectionGMm + brassCorrectionGMm;
  const netMass = Math.max(1, input.gearBodyMassG - input.pocketReliefMassG + input.brassWeightMassG);
  const effectiveCenterOfMassXMm = netResidualMomentGMm / netMass;

  const gravitationalTorqueMNm =
    netResidualMomentGMm * 1e-6 * GRAVITY_MM_S2 * 1e-3 * Math.cos(input.gearAngleRad); // Wait: torque in mN·m = g·mm * 9.80665e-3
  const torqueMNm = netResidualMomentGMm * 9.80665e-3 * Math.cos(input.gearAngleRad);
  void gravitationalTorqueMNm;

  const remainingForBrass = -(rawMoment + pocketCorrectionGMm);
  const requiredBrassMassForZeroMomentG =
    input.brassWeightRadiusMm > 0 ? Math.max(0, remainingForBrass / input.brassWeightRadiusMm) : 0;

  return {
    rawUnbalancedMomentGMm: rawMoment,
    pocketCorrectionGMm,
    brassCorrectionGMm,
    netResidualMomentGMm,
    effectiveCenterOfMassXMm,
    gravitationalTorqueMNm: torqueMNm,
    requiredBrassMassForZeroMomentG,
  };
}
