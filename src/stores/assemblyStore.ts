import { create } from 'zustand';

export type PowerFlowPath = 'all' | 'second' | 'minute' | 'hour';
export type ExplodeSubsystem =
  | 'all'
  | 'front-case'
  | 'hands'
  | 'dial'
  | 'elliptical'
  | 'round-reduction'
  | 'motor-drive';

interface AssemblyState {
  selectedComponentId: string | null;
  multiSelectedIds: string[];
  hoveredComponentId: string | null;
  hiddenComponentIds: string[];
  isolatedComponentId: string | null;
  explodeAmount: number; // 0 .. 1
  explodeSubsystem: ExplodeSubsystem;
  explodeAnimating: 'idle' | 'expanding' | 'collapsing';
  powerFlowPath: PowerFlowPath;
  highlightedStackupId: string | null;
  cameraFocusTargetId: string | null;

  selectComponent: (id: string | null, additive?: boolean) => void;
  setHoveredComponent: (id: string | null) => void;
  toggleVisibility: (id: string) => void;
  setCategoryVisibility: (ids: string[], visible: boolean) => void;
  isolateComponent: (id: string | null) => void;
  resetVisibility: () => void;
  setExplodeAmount: (val: number) => void;
  setExplodeSubsystem: (sub: ExplodeSubsystem) => void;
  triggerAutoExplode: (dir: 'expanding' | 'collapsing') => void;
  stopAutoExplode: () => void;
  setPowerFlowPath: (path: PowerFlowPath) => void;
  setHighlightedStackupId: (id: string | null) => void;
  requestFocusComponent: (id: string | null) => void;
}

export const useAssemblyStore = create<AssemblyState>((set) => ({
  selectedComponentId: null,
  multiSelectedIds: [],
  hoveredComponentId: null,
  hiddenComponentIds: [],
  isolatedComponentId: null,
  explodeAmount: 0,
  explodeSubsystem: 'all',
  explodeAnimating: 'idle',
  powerFlowPath: 'all',
  highlightedStackupId: null,
  cameraFocusTargetId: null,

  selectComponent: (id, additive = false) =>
    set((s) => {
      if (!id) return { selectedComponentId: null, multiSelectedIds: [] };
      if (!additive) return { selectedComponentId: id, multiSelectedIds: [id] };
      const exists = s.multiSelectedIds.includes(id);
      const next = exists
        ? s.multiSelectedIds.filter((x) => x !== id)
        : [...s.multiSelectedIds, id];
      return {
        selectedComponentId: id,
        multiSelectedIds: next,
      };
    }),
  setHoveredComponent: (id) => set({ hoveredComponentId: id }),

  toggleVisibility: (id) =>
    set((s) => ({
      hiddenComponentIds: s.hiddenComponentIds.includes(id)
        ? s.hiddenComponentIds.filter((x) => x !== id)
        : [...s.hiddenComponentIds, id],
    })),

  setCategoryVisibility: (ids, visible) =>
    set((s) => {
      if (visible) {
        return { hiddenComponentIds: s.hiddenComponentIds.filter((x) => !ids.includes(x)) };
      }
      const next = new Set(s.hiddenComponentIds);
      ids.forEach((id) => next.add(id));
      return { hiddenComponentIds: Array.from(next) };
    }),

  isolateComponent: (id) =>
    set((s) => ({
      isolatedComponentId: s.isolatedComponentId === id ? null : id,
      selectedComponentId: id ?? s.selectedComponentId,
    })),

  resetVisibility: () => set({ hiddenComponentIds: [], isolatedComponentId: null }),

  setExplodeAmount: (val) =>
    set({ explodeAmount: Math.max(0, Math.min(1, val)), explodeAnimating: 'idle' }),

  setExplodeSubsystem: (sub) => set({ explodeSubsystem: sub }),

  triggerAutoExplode: (dir) => set({ explodeAnimating: dir }),
  stopAutoExplode: () => set({ explodeAnimating: 'idle' }),

  setPowerFlowPath: (path) => set({ powerFlowPath: path }),
  setHighlightedStackupId: (id) => set({ highlightedStackupId: id }),
  requestFocusComponent: (id) => set({ cameraFocusTargetId: id }),
}));
