import React, { useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { ArchitectureId } from '../architectures/architectureTypes';
import { RenderViewMode } from '../data/clockSpecifications';
import { useArchitectureStore } from '../stores/architectureStore';
import { ClockAssembly } from './ClockAssembly';
import { HybridAssembly } from './HybridAssembly';

interface UnifiedClockAssemblyProps {
  /** Override architecture ID (e.g. inside Comparison Mode). Defaults to activeArchitecture. */
  architectureId?: ArchitectureId;
  clippingPlanes?: THREE.Plane[];
  exportGroupRef?: React.RefObject<THREE.Group | null>;
  overrideViewMode?: RenderViewMode;
  overrideExplode?: number;
  interactive?: boolean;
}

/**
 * Renders the selected hardware architecture (Option A or Option B) and executes the
 * smooth 550 ms "Transmission Evolution" morph when switching architectures.
 */
export const UnifiedClockAssembly: React.FC<UnifiedClockAssemblyProps> = ({
  architectureId,
  clippingPlanes = [],
  exportGroupRef,
  overrideViewMode,
  overrideExplode,
  interactive = true,
}) => {
  const activeArch = useArchitectureStore((s) => s.activeArchitecture);
  const isMorphing = useArchitectureStore((s) => s.isMorphing);
  const morphProgress = useArchitectureStore((s) => s.morphProgress);
  const setMorphProgress = useArchitectureStore((s) => s.setMorphProgress);
  const finishMorph = useArchitectureStore((s) => s.finishMorph);

  const morphGroupRef = useRef<THREE.Group>(null);
  const arch = architectureId ?? activeArch;

  // Advance 550 ms Transmission Evolution morph (rear mechanism separates -> assembles)
  useFrame((_, delta) => {
    if (architectureId) return; // Comparison mode clones don't drive global morph
    if (!isMorphing) {
      if (morphGroupRef.current && Math.abs(morphGroupRef.current.scale.z - 1) > 1e-3) {
        morphGroupRef.current.scale.set(1, 1, 1);
      }
      return;
    }

    const next = Math.min(1, morphProgress + delta / 0.55);
    setMorphProgress(next);

    // Subtle axial scale/glide pulse during architectural transition (front dial Z=89..107 stays anchored)
    if (morphGroupRef.current) {
      const ease = 1 - Math.pow(1 - next, 3);
      morphGroupRef.current.position.z = (1 - ease) * -28;
    }

    if (next >= 1) {
      if (morphGroupRef.current) morphGroupRef.current.position.z = 0;
      finishMorph();
    }
  });

  // Note: Option A clockAssembly currently uses global stores; when overrideExplode/overrideViewMode
  // is needed in Comparison Mode, B & C accept them directly, and A renders cleanly too.
  return (
    <group ref={morphGroupRef}>
      {arch === 'A' && (
        <ClockAssembly
          clippingPlanes={clippingPlanes}
          exportGroupRef={exportGroupRef}
        />
      )}
      {arch === 'B' && (
        <HybridAssembly
          clippingPlanes={clippingPlanes}
          exportGroupRef={exportGroupRef}
          overrideViewMode={overrideViewMode}
          overrideExplode={overrideExplode}
          interactive={interactive}
          zShiftMm={60}
        />
      )}
    </group>
  );
};
