import { create } from 'zustand';
import { FinishVariant, GearMaterialVariant } from '../data/clockSpecifications';

export type QualityPreset = 'low' | 'balanced' | 'high' | 'cinematic';

interface PersistedSettings {
  finishVariant: FinishVariant;
  gearMaterial: GearMaterialVariant;
  quality: QualityPreset;
  showFps: boolean;
  soundPulseEnabled: boolean;
  reducedMotion: boolean;
}

const STORAGE_KEY = 'td01_settings_v1';

function loadSettings(): PersistedSettings {
  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const defaults: PersistedSettings = {
    finishVariant: 'stealth',
    gearMaterial: 'graphite',
    quality: 'high',
    showFps: false,
    soundPulseEnabled: false,
    reducedMotion: Boolean(prefersReduced),
  };
  try {
    const raw = typeof window !== 'undefined' ? window.localStorage.getItem(STORAGE_KEY) : null;
    if (!raw) return defaults;
    return { ...defaults, ...JSON.parse(raw) };
  } catch {
    return defaults;
  }
}

function saveSettings(next: PersistedSettings) {
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    }
  } catch {
    // ignore storage quota errors
  }
}

interface SettingsState extends PersistedSettings {
  showShortcutHelp: boolean;
  showSettingsModal: boolean;
  setFinishVariant: (v: FinishVariant) => void;
  toggleFinishVariant: () => void;
  setGearMaterial: (m: GearMaterialVariant) => void;
  setQuality: (q: QualityPreset) => void;
  setShowFps: (show: boolean) => void;
  setSoundPulseEnabled: (enabled: boolean) => void;
  setReducedMotion: (reduced: boolean) => void;
  setShowShortcutHelp: (show: boolean) => void;
  setShowSettingsModal: (show: boolean) => void;
}

const initial = loadSettings();

export const useSettingsStore = create<SettingsState>((set, get) => ({
  ...initial,
  showShortcutHelp: false,
  showSettingsModal: false,

  setFinishVariant: (v) => {
    const s = get();
    saveSettings({
      finishVariant: v,
      gearMaterial: s.gearMaterial,
      quality: s.quality,
      showFps: s.showFps,
      soundPulseEnabled: s.soundPulseEnabled,
      reducedMotion: s.reducedMotion,
    });
    set({ finishVariant: v });
  },

  toggleFinishVariant: () => {
    const next = get().finishVariant === 'stealth' ? 'gold' : 'stealth';
    get().setFinishVariant(next);
  },

  setGearMaterial: (m) => {
    const s = get();
    saveSettings({
      finishVariant: s.finishVariant,
      gearMaterial: m,
      quality: s.quality,
      showFps: s.showFps,
      soundPulseEnabled: s.soundPulseEnabled,
      reducedMotion: s.reducedMotion,
    });
    set({ gearMaterial: m });
  },

  setQuality: (q) => {
    const s = get();
    saveSettings({
      finishVariant: s.finishVariant,
      gearMaterial: s.gearMaterial,
      quality: q,
      showFps: s.showFps,
      soundPulseEnabled: s.soundPulseEnabled,
      reducedMotion: s.reducedMotion,
    });
    set({ quality: q });
  },

  setShowFps: (show) => {
    const s = get();
    saveSettings({
      finishVariant: s.finishVariant,
      gearMaterial: s.gearMaterial,
      quality: s.quality,
      showFps: show,
      soundPulseEnabled: s.soundPulseEnabled,
      reducedMotion: s.reducedMotion,
    });
    set({ showFps: show });
  },

  setSoundPulseEnabled: (enabled) => {
    const s = get();
    saveSettings({
      finishVariant: s.finishVariant,
      gearMaterial: s.gearMaterial,
      quality: s.quality,
      showFps: s.showFps,
      soundPulseEnabled: enabled,
      reducedMotion: s.reducedMotion,
    });
    set({ soundPulseEnabled: enabled });
  },

  setReducedMotion: (reduced) => {
    const s = get();
    saveSettings({
      finishVariant: s.finishVariant,
      gearMaterial: s.gearMaterial,
      quality: s.quality,
      showFps: s.showFps,
      soundPulseEnabled: s.soundPulseEnabled,
      reducedMotion: reduced,
    });
    set({ reducedMotion: reduced });
  },

  setShowShortcutHelp: (show) => set({ showShortcutHelp: show }),
  setShowSettingsModal: (show) => set({ showSettingsModal: show }),
}));
