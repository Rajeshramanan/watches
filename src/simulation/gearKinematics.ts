/**
 * Focus-pivoted meshing elliptical gear pair kinematics.
 * Provides exact pitch radii, contact point, contact tangent, phase angles,
 * and torque/force direction vectors for a single meshing pair.
 */

import {
  computeEllipticalGearParams,
  EllipticalGearGeometryParams,
  focalPitchRadius,
} from './ellipseMath';
import {
  instantaneousSpeedRatio,
  transformAngleRad,
  TWO_PI,
} from './clockMath';

export interface EllipticalPairKinematics {
  params: EllipticalGearGeometryParams;
  /** Direction angle (radians) from input shaft center to output shaft center in world XY. */
  lineOfCentresAngleRad: number;
  /** Input shaft normal phase phi (rad, CCW positive). */
  phiRad: number;
  /** Output shaft dilated phase theta (rad, CW positive in clock hand space). */
  thetaRad: number;
  /** World Z-rotation for the input gear mesh (where local +X is short radius r_min). */
  inputGearRotationZ: number;
  /** World Z-rotation for the output gear mesh (where local +X is short radius r_min, -X is r_max). */
  outputGearRotationZ: number;
  /** Input pitch radius along the line of centres (mm). */
  inputFocalRadiusMm: number;
  /** Output pitch radius along the line of centres (mm). */
  outputFocalRadiusMm: number;
  /** Sum of pitch radii (must equal 2a = centreDistanceMm). */
  pitchRadiusSumMm: number;
  /** Instantaneous velocity ratio omega_out / omega_in. */
  velocityRatio: number;
  /** Mechanical advantage (torque_out / torque_in = 1 / velocityRatio assuming lossless mesh). */
  mechanicalAdvantage: number;
  /** Contact point along line of centres, measured from input shaft (mm). */
  contactFromInputMm: { x: number; y: number };
  /** Tangent angle of the pitch curves at the contact point (radians in world XY). */
  contactTangentAngleRad: number;
  /** Pressure line / force angle (radians) relative to tangent normal. */
  pressureLineAngleRad: number;
}

/**
 * Compute exact meshing state of an elliptical gear pair.
 *
 * Local gear frame convention:
 * - Pivot focus F1 is at (0, 0).
 * - Geometric center of the ellipse is at (-c, 0).
 * - Minimum focal radius (r_min = a - c) is at local angle psi = 0 (+X).
 * - Maximum focal radius (r_max = a + c) is at local angle psi = pi (-X).
 *
 * At phi = 0 (12 o'clock):
 * - Input gear presents psi_in = 0 (r_min) toward the output shaft (direction beta).
 * - Output gear presents psi_out = pi (r_max) toward the input shaft (direction beta + pi).
 * As phi increases (input rotates CCW by +phi):
 * - inputGearRotationZ = beta + phi
 * - outputGearRotationZ = beta - theta
 */
export function computeEllipticalPairKinematics(input: {
  phiRad: number;
  eccentricity: number;
  toothCount?: number;
  moduleMm?: number;
  pressureAngleDeg?: number;
  backlashMm?: number;
  clearanceMm?: number;
  faceWidthMm?: number;
  lineOfCentresAngleRad?: number;
}): EllipticalPairKinematics {
  const params = computeEllipticalGearParams({
    eccentricity: input.eccentricity,
    toothCount: input.toothCount ?? 40,
    moduleMm: input.moduleMm ?? 1.5,
    pressureAngleDeg: input.pressureAngleDeg ?? 20,
    backlashMm: input.backlashMm ?? 0.2,
    clearanceMm: input.clearanceMm ?? 0.2,
    faceWidthMm: input.faceWidthMm ?? 6,
  });

  const beta = input.lineOfCentresAngleRad ?? 0;
  const phiRad = input.phiRad;
  const thetaRad = transformAngleRad(phiRad, params.eccentricity);

  // Input focal angle facing the output shaft (along world angle beta)
  const psiIn = -phiRad;
  // Output focal angle facing the input shaft (along world angle beta + pi)
  const psiOut = Math.PI + thetaRad;

  const rIn = focalPitchRadius(psiIn, params.majorSemiAxisMm, params.eccentricity);
  const rOut = focalPitchRadius(psiOut, params.majorSemiAxisMm, params.eccentricity);

  const velocityRatio = instantaneousSpeedRatio(phiRad, params.eccentricity);
  const mechanicalAdvantage = 1 / velocityRatio;

  const contactFromInputMm = {
    x: rIn * Math.cos(beta),
    y: rIn * Math.sin(beta),
  };

  // Pitch curve tangent angle in world XY at contact point:
  // In local frame, polar tangent angle relative to radial vector is atan2(r, dr/dpsi).
  const denom = 1 + params.eccentricity * Math.cos(psiIn);
  const drDpsi =
    (params.majorSemiAxisMm *
      (1 - params.eccentricity * params.eccentricity) *
      params.eccentricity *
      Math.sin(psiIn)) /
    (denom * denom);
  // Radial outward vector from input focus is along beta; local CCW tangent adds atan2(r, -dr/dpsi) wait:
  // Point p(psi) = (r cos psi, r sin psi). dp/dpsi = (dr cos psi - r sin psi, dr sin psi + r cos psi).
  // Relative to radial angle psi, angle of dp/dpsi is atan2(r, dr).
  // In world frame, radial angle is beta, and input rotates CCW (+phi), so world tangent along curve:
  const localTangentOffset = Math.atan2(rIn, drDpsi);
  const contactTangentAngleRad = beta + localTangentOffset;

  const alphaRad = (params.pressureAngleDeg * Math.PI) / 180;
  // Line of action is tilted by pressure angle from the common tangent perpendicular (normal to tangent)
  const contactNormalAngle = contactTangentAngleRad - Math.PI / 2;
  const pressureLineAngleRad = contactNormalAngle + alphaRad;

  return {
    params,
    lineOfCentresAngleRad: beta,
    phiRad,
    thetaRad,
    inputGearRotationZ: beta + phiRad,
    outputGearRotationZ: beta - thetaRad,
    inputFocalRadiusMm: rIn,
    outputFocalRadiusMm: rOut,
    pitchRadiusSumMm: rIn + rOut,
    velocityRatio,
    mechanicalAdvantage,
    contactFromInputMm,
    contactTangentAngleRad,
    pressureLineAngleRad,
  };
}

/**
 * Compute meshing phase offsets for a pair of spur gears connected along line angle alpha.
 */
export function computeSpurMeshPhase(
  _teethDriver: number,
  teethDriven: number,
  lineAngleRad: number
): { driverZeroPhase: number; drivenZeroPhase: number } {
  // Tooth 0 on driver points at lineAngleRad; driven tooth-space sits at lineAngleRad + pi
  const driverZeroPhase = lineAngleRad;
  const drivenZeroPhase = lineAngleRad + Math.PI + Math.PI / teethDriven;
  // Normalize within [0, 2*pi)
  return {
    driverZeroPhase: ((driverZeroPhase % TWO_PI) + TWO_PI) % TWO_PI,
    drivenZeroPhase: ((drivenZeroPhase % TWO_PI) + TWO_PI) % TWO_PI,
  };
}
