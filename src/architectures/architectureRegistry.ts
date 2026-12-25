import { ArchitectureDefinition, ArchitectureId } from './architectureTypes';
import { MECHANICAL_ARCHITECTURE } from './mechanical/mechanicalArchitecture';
import { HYBRID_ARCHITECTURE } from './hybrid/hybridArchitecture';

export const ARCHITECTURE_MAP: Record<ArchitectureId, ArchitectureDefinition> = {
  A: MECHANICAL_ARCHITECTURE,
  B: HYBRID_ARCHITECTURE,
};

export const ARCHITECTURE_LIST: ArchitectureDefinition[] = [
  MECHANICAL_ARCHITECTURE,
  HYBRID_ARCHITECTURE,
];

export function getArchitecture(id: ArchitectureId): ArchitectureDefinition {
  return ARCHITECTURE_MAP[id];
}

/**
 * When switching architectures, preserve selection if the same component ID exists,
 * otherwise clear gracefully.
 */
export function resolveComponentAcrossArchitectures(
  prevComponentId: string | null,
  targetArch: ArchitectureId
): string | null {
  if (!prevComponentId) return null;
  const target = ARCHITECTURE_MAP[targetArch];
  if (target.components.some((c) => c.id === prevComponentId)) {
    return prevComponentId;
  }
  return null;
}

export const COMPARISON_MATRIX_ROWS: Array<{
  feature: string;
  a: string;
  b: string;
}> = [
  { feature: 'Motor axes', a: '1 (Common NEMA 17)', b: '3 (1 Mech + 2 Elec)' },
  { feature: 'Elliptical gears', a: '6 (S, M, H pairs)', b: '2 (Seconds Open-Heart)' },
  { feature: 'Seconds dilation', a: 'Mechanical elliptical pair', b: 'Mechanical elliptical pair' },
  { feature: 'Hour & minute dilation', a: 'Mechanical (60:1 & 12:1 + elliptical)', b: 'Electronic firmware + round gears' },
  { feature: 'Inter-hand reduction', a: 'Complex 60:1 & 12:1 gear trains', b: 'None (independent H & M axes)' },
  { feature: 'Front exhibition', a: 'Closed dial (optional window)', b: 'Dedicated Open-Heart aperture' },
  { feature: 'Preliminary case depth (est.)', a: '140 mm', b: '50–80 mm target (68 mm stack)' },
  { feature: 'Independent hand positioning', a: 'No (common-cycle phase)', b: 'Yes (H & M independent; Sec indexed)' },
  { feature: 'Manufacturing complexity', a: 'High (qualitative)', b: 'Medium (qualitative)' },
];
