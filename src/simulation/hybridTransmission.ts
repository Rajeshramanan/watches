import { computeHybridMotorCoords } from '../architectures/hybrid/hybridArchitecture';
import { computeClockKinematics, ClockKinematicState } from './clockMath';
import {
  computeEllipticalPairKinematics,
  computeSpurMeshPhase,
  EllipticalPairKinematics,
} from './gearKinematics';

export interface HybridTransmissionState {
  clock: ClockKinematicState;
  ellipticalSecondPair: EllipticalPairKinematics;
  alphaDeg: number;
  shaftSCoordsMm: { xMm: number; yMm: number };
  motors: {
    secondsConstantRpm: number;
    secondsShaftAngleRad: number; // +phiSecond (CCW)
    minuteMotorAngleRad: number;  // +3 * thetaMinute (CCW)
    minuteMotorRpmInstant: number;
    hourMotorAngleRad: number;    // +4 * thetaHour (CCW)
    hourMotorRpmInstant: number;
  };
  gears: {
    minutePinion16Z: number;
    minuteWheel48Z: number;
    hourPinion16Z: number;
    hourWheel64Z: number;
  };
  coaxialOutputAnglesRad: {
    secondRod: number;
    minuteTube: number;
    hourTube: number;
  };
}

const DEFAULT_COORDS = computeHybridMotorCoords(-22);
const ALPHA_MIN = Math.atan2(
  DEFAULT_COORDS.C.yMm - DEFAULT_COORDS.M_MIN.yMm,
  DEFAULT_COORDS.C.xMm - DEFAULT_COORDS.M_MIN.xMm
);
const ALPHA_HR = Math.atan2(
  DEFAULT_COORDS.C.yMm - DEFAULT_COORDS.M_HR.yMm,
  DEFAULT_COORDS.C.xMm - DEFAULT_COORDS.M_HR.xMm
);

const MIN_PHASE = computeSpurMeshPhase(16, 48, ALPHA_MIN);
const HR_PHASE = computeSpurMeshPhase(16, 64, ALPHA_HR);

export function computeHybridTransmission(
  simulationSeconds: number,
  eccentricity: number,
  alphaDeg = -22
): HybridTransmissionState {
  const clock = computeClockKinematics(simulationSeconds, eccentricity);
  const coords = computeHybridMotorCoords(alphaDeg);
  const betaStoC = Math.atan2(
    coords.C.yMm - coords.S_SEC.yMm,
    coords.C.xMm - coords.S_SEC.xMm
  );

  const ellipticalSecondPair = computeEllipticalPairKinematics({
    phiRad: clock.second.normalAngleRad,
    eccentricity,
    lineOfCentresAngleRad: betaStoC,
  });

  // Output coaxial shafts rotate CW (-theta) regardless of physical placement angle alphaDeg
  const secondRod = -clock.second.dilatedAngleRad;
  const minuteTube = -clock.minute.dilatedAngleRad;
  const hourTube = -clock.hour.dilatedAngleRad;

  const minuteMotorAngleRad = 3 * clock.minute.dilatedAngleRad;
  const hourMotorAngleRad = 4 * clock.hour.dilatedAngleRad;

  return {
    clock,
    ellipticalSecondPair,
    alphaDeg,
    shaftSCoordsMm: coords.S_SEC,
    motors: {
      secondsConstantRpm: 1.0,
      secondsShaftAngleRad: clock.second.normalAngleRad,
      minuteMotorAngleRad,
      minuteMotorRpmInstant: 3 * clock.minute.instantaneousOutputRpm,
      hourMotorAngleRad,
      hourMotorRpmInstant: 4 * clock.hour.instantaneousOutputRpm,
    },
    gears: {
      minutePinion16Z: minuteMotorAngleRad + MIN_PHASE.driverZeroPhase,
      minuteWheel48Z: minuteTube + MIN_PHASE.drivenZeroPhase,
      hourPinion16Z: hourMotorAngleRad + HR_PHASE.driverZeroPhase,
      hourWheel64Z: hourTube + HR_PHASE.drivenZeroPhase,
    },
    coaxialOutputAnglesRad: {
      secondRod,
      minuteTube,
      hourTube,
    },
  };
}
