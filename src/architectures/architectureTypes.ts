/**
 * Shared types for the two TIME / DILATION hardware architectures:
 * - A (TD-01): Full Mechanical Triple Elliptical Transmission
 * - B (TD-02): Hybrid Open-Heart (Mechanical Seconds Elliptical + Electronic Hour/Minute)
 */

export type ArchitectureId = 'A' | 'B';

export interface ArchitectureComponentMeta {
  id: string;
  partNumber: string;
  name: string;
  category: string;
  material: string;
  dimensionsMm: string;
  toothCount?: number;
  gearModuleMm?: number;
  shaftId?: string;
  nominalZRangeMm: [number, number];
  explodeOffsetZMm: number;
  explodeRadialMm?: [number, number];
  description: string;
  engineeringFunction: string;
  connectedComponents: string[];
  sourcingStatus: string;
  designStatus: 'Preliminary' | 'Mathematically Verified' | 'Requires Physical Check';
  notes: string;
}

export interface ArchitectureStackupLayer {
  id: string;
  name: string;
  startZMm: number;
  endZMm: number;
  thicknessMm: number;
  subsystem: string;
  notes: string;
}

export interface ArchitectureBomItem {
  itemNo: number;
  partNumber: string;
  name: string;
  category: string;
  qty: number;
  material: string;
  specification: string;
  sourcing: string;
  status: string;
}

export interface ArchitectureElectronicNode {
  id: string;
  label: string;
  sub: string;
  x: number;
  y: number;
  w: number;
  h: number;
  componentId: string;
  details: string;
}

export interface ArchitecturePrintablePart {
  id: string;
  name: string;
  bboxMm: [number, number, number];
  qty: number;
  material: 'PLA+' | 'PETG';
  layerHeightMm: number;
  walls: number;
  outerSpeedMmS: string;
  estVolumeCm3: number;
  note: string;
}

export interface ArchitectureDefinition {
  id: ArchitectureId;
  code: string;
  shortLabel: string;
  name: string;
  tagline: string;
  summary: string;
  ellipticalGearCount: number;
  motorAxisCount: number;
  roundGearCount: number;
  nominalDepthMm: number;
  depthTargetNote: string;
  dynamicEccentricitySupported: boolean;
  dynamicEccentricityNote: string;
  homingCapability: 'Common-Cycle Only' | 'Hybrid (Sec Index + Elec H/M)' | 'Independent 3-Axis';
  homingDescription: string;
  caseShellZRangeMm: [number, number];
  dialZMm: number;
  handZPositionsMm: { hour: number; minute: number; second: number };
  crystalZMm: number;
  rearCoverZMm: number;
  components: ArchitectureComponentMeta[];
  stackup: ArchitectureStackupLayer[];
  bom: ArchitectureBomItem[];
  electronicsNodes: ArchitectureElectronicNode[];
  electronicsWires: Array<{ d: string; color: string; dashed?: boolean }>;
  printableParts: ArchitecturePrintablePart[];
  limitations: string[];
}
