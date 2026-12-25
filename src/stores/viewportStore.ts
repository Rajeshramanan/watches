import { create } from 'zustand';
import { RenderViewMode } from '../data/clockSpecifications';

export type MainNavSection =
  | 'overview'
  | 'assembly'
  | 'dynamics'
  | 'engineering'
  | 'manufacturing';

export type EngineeringSubTab =
  | 'transmission'
  | 'electronics'
  | 'shafts'
  | 'crossSection'
  | 'validation'
  | 'documentation';

export type DynamicsSubTab = 'mechanicalHeart' | 'dilation' | 'gearLab' | 'counterbalance';
export type ManufacturingSubTab = 'printBed' | 'testRig' | 'bomExports';

export type ComparisonPreset =
  | 'front'
  | 'rear'
  | 'side'
  | 'exploded'
  | 'powerflow'
  | 'transparent';

export type CameraPreset = 'front' | 'rear' | 'side' | 'top' | 'iso' | 'openHeart' | 'reset';
export type CameraProjection = 'perspective' | 'orthographic';

export interface MeasurementPoint {
  label: string;
  positionMm: [number, number, number];
}

interface ViewportState {
  activeSection: MainNavSection;
  engineeringTab: EngineeringSubTab;
  dynamicsTab: DynamicsSubTab;
  manufacturingTab: ManufacturingSubTab;
  comparisonMode: boolean;
  comparisonPreset: ComparisonPreset;
  comparisonSyncOrbit: boolean;
  cinematicTourOpen: boolean;

  viewMode: RenderViewMode;
  xrayOpacity: number;
  cameraPreset: CameraPreset;
  cameraPresetNonce: number;
  cameraProjection: CameraProjection;
  clippingEnabled: boolean;
  clipXMm: number;
  clipYMm: number;
  clipZMm: number;
  clipAxisActive: 'x' | 'y' | 'z';
  sixtySecondMode: boolean;
  distortionOverlay: boolean;
  showComponentLabels: boolean;
  measurementMode: boolean;
  measurementPoints: MeasurementPoint[];
  heartbeatEnabled: boolean;
  museumMode: boolean;
  toolMode: 'select' | 'orbit' | 'pan' | 'measure';

  setActiveSection: (sec: MainNavSection) => void;
  setEngineeringTab: (tab: EngineeringSubTab) => void;
  setDynamicsTab: (tab: DynamicsSubTab) => void;
  setManufacturingTab: (tab: ManufacturingSubTab) => void;
  setComparisonMode: (enabled: boolean) => void;
  setComparisonPreset: (preset: ComparisonPreset) => void;
  setComparisonSyncOrbit: (sync: boolean) => void;
  setCinematicTourOpen: (open: boolean) => void;

  setViewMode: (mode: RenderViewMode) => void;
  setXrayOpacity: (opacity: number) => void;
  triggerCameraPreset: (preset: CameraPreset) => void;
  setCameraProjection: (proj: CameraProjection) => void;
  setClippingEnabled: (enabled: boolean) => void;
  setClipValue: (axis: 'x' | 'y' | 'z', valMm: number) => void;
  setClipAxisActive: (axis: 'x' | 'y' | 'z') => void;
  setSixtySecondMode: (enabled: boolean) => void;
  setDistortionOverlay: (enabled: boolean) => void;
  setShowComponentLabels: (show: boolean) => void;
  setMeasurementMode: (enabled: boolean) => void;
  addMeasurementPoint: (pt: MeasurementPoint) => void;
  clearMeasurementPoints: () => void;
  setHeartbeatEnabled: (enabled: boolean) => void;
  setMuseumMode: (enabled: boolean) => void;
  setToolMode: (tool: 'select' | 'orbit' | 'pan' | 'measure') => void;
}

export const useViewportStore = create<ViewportState>((set) => ({
  activeSection: 'overview',
  engineeringTab: 'transmission',
  dynamicsTab: 'dilation',
  manufacturingTab: 'printBed',
  comparisonMode: false,
  comparisonPreset: 'front',
  comparisonSyncOrbit: true,
  cinematicTourOpen: false,

  viewMode: 'cinematic',
  xrayOpacity: 0.24,
  cameraPreset: 'reset',
  cameraPresetNonce: 0,
  cameraProjection: 'perspective',
  clippingEnabled: false,
  clipXMm: 140,
  clipYMm: 160,
  clipZMm: 115,
  clipAxisActive: 'z',
  sixtySecondMode: false,
  distortionOverlay: false,
  showComponentLabels: false,
  measurementMode: false,
  measurementPoints: [],
  heartbeatEnabled: true,
  museumMode: false,
  toolMode: 'orbit',

  setActiveSection: (sec) => set({ activeSection: sec, comparisonMode: false }),
  setEngineeringTab: (tab) => set({ engineeringTab: tab }),
  setDynamicsTab: (tab) => set({ dynamicsTab: tab }),
  setManufacturingTab: (tab) => set({ manufacturingTab: tab }),
  setComparisonMode: (enabled) => set({ comparisonMode: enabled }),
  setComparisonPreset: (preset) => set({ comparisonPreset: preset }),
  setComparisonSyncOrbit: (sync) => set({ comparisonSyncOrbit: sync }),
  setCinematicTourOpen: (open) => set({ cinematicTourOpen: open }),

  setViewMode: (mode) =>
    set({
      viewMode: mode,
      clippingEnabled: mode === 'crossSection',
    }),

  setXrayOpacity: (opacity) => set({ xrayOpacity: Math.max(0.05, Math.min(0.85, opacity)) }),

  triggerCameraPreset: (preset) =>
    set((s) => ({ cameraPreset: preset, cameraPresetNonce: s.cameraPresetNonce + 1 })),

  setCameraProjection: (proj) => set({ cameraProjection: proj }),
  setClippingEnabled: (enabled) => set({ clippingEnabled: enabled }),

  setClipValue: (axis, valMm) =>
    set(
      axis === 'x'
        ? { clipXMm: valMm }
        : axis === 'y'
          ? { clipYMm: valMm }
          : { clipZMm: valMm }
    ),

  setClipAxisActive: (axis) => set({ clipAxisActive: axis }),
  setSixtySecondMode: (enabled) => set({ sixtySecondMode: enabled }),
  setDistortionOverlay: (enabled) => set({ distortionOverlay: enabled }),
  setShowComponentLabels: (show) => set({ showComponentLabels: show }),
  setMeasurementMode: (enabled) =>
    set({
      measurementMode: enabled,
      measurementPoints: [],
      toolMode: enabled ? 'measure' : 'orbit',
    }),
  addMeasurementPoint: (pt) =>
    set((s) => ({
      measurementPoints: s.measurementPoints.length >= 2 ? [pt] : [...s.measurementPoints, pt],
    })),
  clearMeasurementPoints: () => set({ measurementPoints: [] }),
  setHeartbeatEnabled: (enabled) => set({ heartbeatEnabled: enabled }),
  setMuseumMode: (enabled) => set({ museumMode: enabled }),
  setToolMode: (tool) => set({ toolMode: tool, measurementMode: tool === 'measure' }),
}));
