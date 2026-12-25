import { create } from 'zustand';
import { ArchitectureId } from '../architectures/architectureTypes';
import { resolveComponentAcrossArchitectures } from '../architectures/architectureRegistry';
import { useAssemblyStore } from './assemblyStore';

export type HybridDialMode = 'closed' | 'open-heart' | 'skeleton' | 'transparent';
export type ApertureShape = 'double-lobed' | 'capsule' | 'asymmetric';
export type ExhibitionLevel = 'full' | 'partial' | 'tooth-contact';
export type EllipticalGearFinish =
  | 'brass'
  | 'champagne'
  | 'silver'
  | 'graphite'
  | 'gunmetal'
  | 'polymer';
export type BridgeFinish = 'silver' | 'champagne' | 'gunmetal';

interface PerArchitectureUiState {
  selectedComponentId: string | null;
  hiddenComponentIds: string[];
  explodeAmount: number;
}

interface ArchitectureStoreState {
  activeArchitecture: ArchitectureId;
  previousArchitecture: ArchitectureId | null;
  morphProgress: number;
  isMorphing: boolean;
  morphEnabled: boolean;

  // Option B Open-Heart & Mechanism Placement controls
  hybridDialMode: HybridDialMode;
  openHeartAlphaDeg: number; // placement angle around C (default -22 deg lower-right)
  apertureShape: ApertureShape;
  exhibitionLevel: ExhibitionLevel;
  apertureMarginMm: number;
  ellipticalGearFinish: EllipticalGearFinish;
  bridgeFinish: BridgeFinish;
  showProtectiveCover: boolean;

  // Mechanical Heart interactive mode
  mechanicalHeartMode: boolean;
  mechanicalHeartStyle: 'cinematic' | 'engineering';
  showEnvelopeOverlay: boolean;
  followPowerActive: boolean;
  handHighlightFocus: 'none' | 'second' | 'minute' | 'hour';

  // Option B electronic hour/minute firmware parameters
  electronicBacklashComp: boolean;
  electronicBacklashDeg: number;
  electronicAccelLimitDegS2: number;
  electronicMaxSpeedRpm: number;
  independentHomingState: Record<'hour' | 'minute', 'IDLE' | 'HOMING' | 'LOCKED'>;

  // Preserved per-architecture UI state
  perArch: Record<ArchitectureId, PerArchitectureUiState>;

  switchArchitecture: (next: ArchitectureId) => void;
  setMorphProgress: (p: number) => void;
  finishMorph: () => void;
  setMorphEnabled: (enabled: boolean) => void;
  setHybridDialMode: (mode: HybridDialMode) => void;
  setOpenHeartAlphaDeg: (deg: number) => void;
  setApertureShape: (shape: ApertureShape) => void;
  setExhibitionLevel: (lvl: ExhibitionLevel) => void;
  setApertureMarginMm: (mm: number) => void;
  setEllipticalGearFinish: (f: EllipticalGearFinish) => void;
  setBridgeFinish: (f: BridgeFinish) => void;
  setShowProtectiveCover: (show: boolean) => void;
  setMechanicalHeartMode: (enabled: boolean) => void;
  setMechanicalHeartStyle: (style: 'cinematic' | 'engineering') => void;
  setShowEnvelopeOverlay: (show: boolean) => void;
  setFollowPowerActive: (active: boolean) => void;
  setHandHighlightFocus: (hand: 'none' | 'second' | 'minute' | 'hour') => void;
  setElectronicBacklashComp: (enabled: boolean) => void;
  setElectronicBacklashDeg: (deg: number) => void;
  setElectronicAccelLimit: (v: number) => void;
  setElectronicMaxSpeedRpm: (v: number) => void;
  triggerIndependentHoming: (axis: 'hour' | 'minute' | 'all') => void;
}

const ARCH_STORAGE_KEY = 'td_active_arch_v3';

function loadInitialArch(): ArchitectureId {
  try {
    const v = typeof window !== 'undefined' ? window.localStorage.getItem(ARCH_STORAGE_KEY) : null;
    if (v === 'A' || v === 'B') return v;
  } catch {
    // ignore
  }
  return 'B'; // Option B Hybrid Open-Heart is default!
}

export const useArchitectureStore = create<ArchitectureStoreState>((set, get) => ({
  activeArchitecture: loadInitialArch(),
  previousArchitecture: null,
  morphProgress: 1,
  isMorphing: false,
  morphEnabled: true,

  hybridDialMode: 'open-heart',
  openHeartAlphaDeg: -5,
  apertureShape: 'double-lobed',
  exhibitionLevel: 'full',
  apertureMarginMm: 1.5,
  ellipticalGearFinish: 'brass',
  bridgeFinish: 'silver',
  showProtectiveCover: true,

  mechanicalHeartMode: false,
  mechanicalHeartStyle: 'engineering',
  showEnvelopeOverlay: true,
  followPowerActive: false,
  handHighlightFocus: 'none',

  electronicBacklashComp: true,
  electronicBacklashDeg: 0.25,
  electronicAccelLimitDegS2: 180,
  electronicMaxSpeedRpm: 12,
  independentHomingState: { hour: 'LOCKED', minute: 'LOCKED' },

  perArch: {
    A: { selectedComponentId: null, hiddenComponentIds: [], explodeAmount: 0 },
    B: { selectedComponentId: null, hiddenComponentIds: [], explodeAmount: 0 },
  },

  switchArchitecture: (next) => {
    const current = get().activeArchitecture;
    if (current === next) return;

    const assembly = useAssemblyStore.getState();
    const updatedPerArch = {
      ...get().perArch,
      [current]: {
        selectedComponentId: assembly.selectedComponentId,
        hiddenComponentIds: assembly.hiddenComponentIds,
        explodeAmount: assembly.explodeAmount,
      },
    };

    const targetSaved = updatedPerArch[next];
    const resolvedSelection =
      targetSaved.selectedComponentId ??
      resolveComponentAcrossArchitectures(assembly.selectedComponentId, next);

    assembly.selectComponent(resolvedSelection);
    assembly.resetVisibility();
    if (targetSaved.hiddenComponentIds.length > 0) {
      assembly.setCategoryVisibility(targetSaved.hiddenComponentIds, false);
    }
    assembly.setExplodeAmount(targetSaved.explodeAmount);

    try {
      window.localStorage.setItem(ARCH_STORAGE_KEY, next);
    } catch {
      // ignore
    }

    const doMorph = get().morphEnabled;
    set({
      previousArchitecture: current,
      activeArchitecture: next,
      perArch: updatedPerArch,
      isMorphing: doMorph,
      morphProgress: doMorph ? 0 : 1,
      mechanicalHeartMode: next === 'A' ? false : get().mechanicalHeartMode,
    });
  },

  setMorphProgress: (p) => set({ morphProgress: Math.max(0, Math.min(1, p)) }),
  finishMorph: () => set({ isMorphing: false, morphProgress: 1, previousArchitecture: null }),
  setMorphEnabled: (enabled) => set({ morphEnabled: enabled }),
  setHybridDialMode: (mode) => set({ hybridDialMode: mode }),
  setOpenHeartAlphaDeg: (deg) => set({ openHeartAlphaDeg: deg }),
  setApertureShape: (shape) => set({ apertureShape: shape }),
  setExhibitionLevel: (lvl) => set({ exhibitionLevel: lvl }),
  setApertureMarginMm: (mm) => set({ apertureMarginMm: mm }),
  setEllipticalGearFinish: (f) => set({ ellipticalGearFinish: f }),
  setBridgeFinish: (f) => set({ bridgeFinish: f }),
  setShowProtectiveCover: (show) => set({ showProtectiveCover: show }),
  setMechanicalHeartMode: (enabled) => set({ mechanicalHeartMode: enabled }),
  setMechanicalHeartStyle: (style) => set({ mechanicalHeartStyle: style }),
  setShowEnvelopeOverlay: (show) => set({ showEnvelopeOverlay: show }),
  setFollowPowerActive: (active) => set({ followPowerActive: active }),
  setHandHighlightFocus: (hand) => set({ handHighlightFocus: hand }),
  setElectronicBacklashComp: (enabled) => set({ electronicBacklashComp: enabled }),
  setElectronicBacklashDeg: (deg) => set({ electronicBacklashDeg: deg }),
  setElectronicAccelLimit: (v) => set({ electronicAccelLimitDegS2: v }),
  setElectronicMaxSpeedRpm: (v) => set({ electronicMaxSpeedRpm: v }),
  triggerIndependentHoming: (axis) => {
    const next = { ...get().independentHomingState };
    if (axis === 'all') {
      next.hour = 'HOMING';
      next.minute = 'HOMING';
    } else {
      next[axis] = 'HOMING';
    }
    set({ independentHomingState: next });
    setTimeout(() => {
      const done = { ...get().independentHomingState };
      if (axis === 'all') {
        done.hour = 'LOCKED';
        done.minute = 'LOCKED';
      } else {
        done[axis] = 'LOCKED';
      }
      set({ independentHomingState: done });
    }, 650);
  },
}));
