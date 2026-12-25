import { create } from 'zustand';
import { dateToClockSeconds } from '../simulation/clockMath';
import { canonicalClock } from '../simulation/simulationClock';
import { MicrosteppingMode } from '../simulation/motorModel';

interface SimulationState {
  isPlaying: boolean;
  direction: 1 | -1;
  speedMultiplier: number;
  realTimeSync: boolean;
  eccentricity: number;
  microstepQuantize: boolean;
  microstepping: MicrosteppingMode;
  powerFailed: boolean;
  rtcElapsedDuringOutageSec: number;
  catchingUp: boolean;
  /** Throttled UI readout of simulationSeconds (updated ~10 Hz, not 60 Hz). */
  uiSimulationSeconds: number;

  togglePlay: () => void;
  setPlaying: (playing: boolean) => void;
  setDirection: (dir: 1 | -1) => void;
  setSpeedMultiplier: (speed: number) => void;
  setRealTimeSync: (sync: boolean) => void;
  setSimulationSeconds: (sec: number) => void;
  stepSeconds: (deltaSec: number) => void;
  restartToNoon: () => void;
  setEccentricity: (e: number) => void;
  setMicrostepping: (m: MicrosteppingMode) => void;
  setMicrostepQuantize: (q: boolean) => void;
  triggerPowerFailure: () => void;
  restorePowerAndHome: () => void;
  syncUiClockFromCanonical: () => void;
}

export const useSimulationStore = create<SimulationState>((set) => ({
  isPlaying: canonicalClock.isPlaying,
  direction: canonicalClock.direction,
  speedMultiplier: canonicalClock.speedMultiplier,
  realTimeSync: canonicalClock.realTimeSync,
  eccentricity: canonicalClock.eccentricity,
  microstepQuantize: canonicalClock.microstepQuantize,
  microstepping: canonicalClock.microstepping,
  powerFailed: canonicalClock.powerFailed,
  rtcElapsedDuringOutageSec: canonicalClock.rtcElapsedDuringOutageSec,
  catchingUp: canonicalClock.catchingUp,
  uiSimulationSeconds: canonicalClock.simulationSeconds,

  togglePlay: () =>
    set((s) => {
      const next = !s.isPlaying;
      canonicalClock.isPlaying = next;
      return { isPlaying: next };
    }),

  setPlaying: (playing) => {
    canonicalClock.isPlaying = playing;
    set({ isPlaying: playing });
  },

  setDirection: (dir) => {
    canonicalClock.direction = dir;
    if (dir === -1) canonicalClock.realTimeSync = false;
    set({ direction: dir, realTimeSync: dir === -1 ? false : canonicalClock.realTimeSync });
  },

  setSpeedMultiplier: (speed) => {
    canonicalClock.speedMultiplier = speed;
    if (speed !== 1) canonicalClock.realTimeSync = false;
    set({ speedMultiplier: speed, realTimeSync: canonicalClock.realTimeSync });
  },

  setRealTimeSync: (sync) => {
    canonicalClock.realTimeSync = sync;
    if (sync) {
      canonicalClock.speedMultiplier = 1;
      canonicalClock.direction = 1;
      canonicalClock.isPlaying = true;
      canonicalClock.simulationSeconds = dateToClockSeconds(new Date());
      set({
        realTimeSync: true,
        speedMultiplier: 1,
        direction: 1,
        isPlaying: true,
        uiSimulationSeconds: canonicalClock.simulationSeconds,
      });
    } else {
      set({ realTimeSync: false });
    }
  },

  setSimulationSeconds: (sec) => {
    canonicalClock.realTimeSync = false;
    canonicalClock.simulationSeconds = sec;
    set({ realTimeSync: false, uiSimulationSeconds: sec });
  },

  stepSeconds: (deltaSec) => {
    canonicalClock.realTimeSync = false;
    canonicalClock.simulationSeconds += deltaSec;
    set({ realTimeSync: false, uiSimulationSeconds: canonicalClock.simulationSeconds });
  },

  restartToNoon: () => {
    canonicalClock.realTimeSync = false;
    canonicalClock.simulationSeconds = 0;
    set({ realTimeSync: false, uiSimulationSeconds: 0 });
  },

  setEccentricity: (e) => {
    const clamped = Math.max(0, Math.min(0.5, Number(e.toFixed(4))));
    canonicalClock.eccentricity = clamped;
    set({ eccentricity: clamped });
  },

  setMicrostepping: (m) => {
    canonicalClock.microstepping = m;
    set({ microstepping: m });
  },

  setMicrostepQuantize: (q) => {
    canonicalClock.microstepQuantize = q;
    set({ microstepQuantize: q });
  },

  triggerPowerFailure: () => {
    canonicalClock.powerFailed = true;
    canonicalClock.rtcElapsedDuringOutageSec = 0;
    canonicalClock.catchingUp = false;
    set({ powerFailed: true, rtcElapsedDuringOutageSec: 0, catchingUp: false });
  },

  restorePowerAndHome: () => {
    const delta = canonicalClock.rtcElapsedDuringOutageSec;
    canonicalClock.powerFailed = false;
    canonicalClock.catchingUp = delta > 0.05;
    canonicalClock.catchUpTargetDeltaSec = delta;
    canonicalClock.rtcElapsedDuringOutageSec = 0;
    set({
      powerFailed: false,
      catchingUp: canonicalClock.catchingUp,
      rtcElapsedDuringOutageSec: 0,
    });
  },

  syncUiClockFromCanonical: () => {
    set({
      uiSimulationSeconds: canonicalClock.simulationSeconds,
      rtcElapsedDuringOutageSec: canonicalClock.rtcElapsedDuringOutageSec,
      catchingUp: canonicalClock.catchingUp,
    });
  },
}));
