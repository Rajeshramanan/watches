import { computeClockKinematics, ClockKinematicState, TWO_PI } from './clockMath';
import { computeSpurMeshPhase } from './gearKinematics';
import { MicrosteppingMode } from './motorModel';

const ELECTRONIC_MOTOR_COORDS = {
  C: { xMm: 0, yMm: 0 },
  M_SEC: { xMm: 30.0, yMm: 0.0 },
  M_MIN: { xMm: -20.0, yMm: 34.641016 },
  M_HR: { xMm: -20.0, yMm: -34.641016 },
} as const;

export interface ElectronicFirmwareOptions {
  microstepQuantize?: boolean;
  microstepping?: MicrosteppingMode;
  backlashCompEnabled?: boolean;
  simulatedBacklashDeg?: number;
  motorStepsPerRev?: number;
}

export interface ElectronicTransmissionState {
  clock: ClockKinematicState;
  motors: {
    secMotorAngleRad: number; // 2x dilated sec (CCW +)
    minMotorAngleRad: number; // 3x dilated min (CCW +)
    hrMotorAngleRad: number;  // 3x dilated hr (CCW +)
    secMotorRpmInstant: number;
    minMotorRpmInstant: number;
    hrMotorRpmInstant: number;
    quantizationErrorDeg: { second: number; minute: number; hour: number };
  };
  gears: {
    secPinion20Z: number;
    secWheel40Z: number;
    minPinion20Z: number;
    minWheel60Z: number;
    hrPinion20Z: number;
    hrWheel60Z: number;
  };
  coaxialOutputAnglesRad: {
    secondRod: number;
    minuteTube: number;
    hourTube: number;
  };
}

const ALPHA_SEC = Math.atan2(
  ELECTRONIC_MOTOR_COORDS.C.yMm - ELECTRONIC_MOTOR_COORDS.M_SEC.yMm,
  ELECTRONIC_MOTOR_COORDS.C.xMm - ELECTRONIC_MOTOR_COORDS.M_SEC.xMm
);
const ALPHA_MIN = Math.atan2(
  ELECTRONIC_MOTOR_COORDS.C.yMm - ELECTRONIC_MOTOR_COORDS.M_MIN.yMm,
  ELECTRONIC_MOTOR_COORDS.C.xMm - ELECTRONIC_MOTOR_COORDS.M_MIN.xMm
);
const ALPHA_HR = Math.atan2(
  ELECTRONIC_MOTOR_COORDS.C.yMm - ELECTRONIC_MOTOR_COORDS.M_HR.yMm,
  ELECTRONIC_MOTOR_COORDS.C.xMm - ELECTRONIC_MOTOR_COORDS.M_HR.xMm
);

const SEC_PHASE = computeSpurMeshPhase(20, 40, ALPHA_SEC);
const MIN_PHASE = computeSpurMeshPhase(20, 60, ALPHA_MIN);
const HR_PHASE = computeSpurMeshPhase(20, 60, ALPHA_HR);

function quantizeMotorAngle(angleRad: number, microstepsPerRev: number): number {
  const stepRad = TWO_PI / microstepsPerRev;
  return Math.round(angleRad / stepRad) * stepRad;
}

export function computeElectronicTransmission(
  simulationSeconds: number,
  eccentricity: number,
  firmware?: ElectronicFirmwareOptions
): ElectronicTransmissionState {
  const clock = computeClockKinematics(simulationSeconds, eccentricity);

  const idealSecMotor = 2 * clock.second.dilatedAngleRad;
  const idealMinMotor = 3 * clock.minute.dilatedAngleRad;
  const idealHrMotor = 3 * clock.hour.dilatedAngleRad;

  const stepsPerRev = (firmware?.motorStepsPerRev ?? 200) * (firmware?.microstepping ?? 64);
  const secMotorAngleRad = firmware?.microstepQuantize
    ? quantizeMotorAngle(idealSecMotor, stepsPerRev)
    : idealSecMotor;
  const minMotorAngleRad = firmware?.microstepQuantize
    ? quantizeMotorAngle(idealMinMotor, stepsPerRev)
    : idealMinMotor;
  const hrMotorAngleRad = firmware?.microstepQuantize
    ? quantizeMotorAngle(idealHrMotor, stepsPerRev)
    : idealHrMotor;

  // Optional backlash error unless compensated by firmware
  const rawBacklashRad =
    firmware?.simulatedBacklashDeg && !firmware.backlashCompEnabled
      ? (firmware.simulatedBacklashDeg * Math.PI) / 180
      : 0;

  const secondRod = -(secMotorAngleRad / 2) + rawBacklashRad;
  const minuteTube = -(minMotorAngleRad / 3) + rawBacklashRad;
  const hourTube = -(hrMotorAngleRad / 3) + rawBacklashRad;

  const radToDeg = 180 / Math.PI;
  return {
    clock,
    motors: {
      secMotorAngleRad,
      minMotorAngleRad,
      hrMotorAngleRad,
      secMotorRpmInstant: 2 * clock.second.instantaneousOutputRpm,
      minMotorRpmInstant: 3 * clock.minute.instantaneousOutputRpm,
      hrMotorRpmInstant: 3 * clock.hour.instantaneousOutputRpm,
      quantizationErrorDeg: {
        second: ((idealSecMotor - secMotorAngleRad) / 2) * radToDeg,
        minute: ((idealMinMotor - minMotorAngleRad) / 3) * radToDeg,
        hour: ((idealHrMotor - hrMotorAngleRad) / 3) * radToDeg,
      },
    },
    gears: {
      secPinion20Z: secMotorAngleRad + SEC_PHASE.driverZeroPhase,
      secWheel40Z: secondRod + SEC_PHASE.drivenZeroPhase,
      minPinion20Z: minMotorAngleRad + MIN_PHASE.driverZeroPhase,
      minWheel60Z: minuteTube + MIN_PHASE.drivenZeroPhase,
      hrPinion20Z: hrMotorAngleRad + HR_PHASE.driverZeroPhase,
      hrWheel60Z: hourTube + HR_PHASE.drivenZeroPhase,
    },
    coaxialOutputAnglesRad: {
      secondRod,
      minuteTube,
      hourTube,
    },
  };
}
