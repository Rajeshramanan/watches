/**
 * NEMA 17 stepper motor microstepping and quantized command model.
 * Allows comparison between ideal continuous time and quantized microstep pulses.
 */

import { MOTOR_SPECS } from '../data/clockSpecifications';

export type MicrosteppingMode = 16 | 32 | 64;

export interface MotorTelemetry {
  microstepping: MicrosteppingMode;
  fullStepsPerRev: number;
  microstepsPerRev: number;
  motorRpm: number;
  stepPulseFrequencyHz: number;
  stepAngleDeg: number;
  quantizedSecondsTime: (continuousSeconds: number) => number;
}

export function computeMotorTelemetry(
  microstepping: MicrosteppingMode,
  motorRpm = MOTOR_SPECS.nominalRpm
): MotorTelemetry {
  const fullStepsPerRev = MOTOR_SPECS.stepsPerRevolution;
  const microstepsPerRev = fullStepsPerRev * microstepping;
  const revolutionsPerSecond = motorRpm / 60;
  const stepPulseFrequencyHz = microstepsPerRev * revolutionsPerSecond;
  const stepAngleDeg = 360 / microstepsPerRev;

  return {
    microstepping,
    fullStepsPerRev,
    microstepsPerRev,
    motorRpm,
    stepPulseFrequencyHz,
    stepAngleDeg,
    quantizedSecondsTime: (continuousSeconds: number) => {
      // One motor rev = 60 seconds
      const totalSteps = Math.floor((continuousSeconds / 60) * microstepsPerRev);
      return (totalSteps / microstepsPerRev) * 60;
    },
  };
}
