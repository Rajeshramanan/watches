import * as THREE from 'three';
import { HAND_SPECS } from '../data/clockSpecifications';

/**
 * Create skeletonized lance/leaf watch hand blade pointing along +Y from (0,0).
 * Separate counterweight geometry is generated separately so it can be highlighted and selected independently.
 */
export function createLanceHandGeometry(
  kind: 'hour' | 'minute'
): THREE.BufferGeometry {
  const spec = HAND_SPECS[kind];
  const L = spec.forwardLengthMm;
  const tailStub = kind === 'hour' ? 10 : 12;
  const maxHalfW = kind === 'hour' ? 7.4 : 6.2;
  const hubR = kind === 'hour' ? 8.2 : 5.6;
  const boreR = spec.shaftDiameterMm * 0.5;

  const shape = new THREE.Shape();
  // Start at tail stub left, sweep through hub, widen to lance shoulder, taper to crisp needle tip at +L
  shape.moveTo(-2.6, -tailStub);
  shape.lineTo(-hubR, -1.5);
  shape.quadraticCurveTo(-hubR * 1.05, 6, -maxHalfW, L * 0.28);
  shape.quadraticCurveTo(-maxHalfW * 0.55, L * 0.68, -0.55, L);
  shape.lineTo(0.55, L);
  shape.quadraticCurveTo(maxHalfW * 0.55, L * 0.68, maxHalfW, L * 0.28);
  shape.quadraticCurveTo(hubR * 1.05, 6, hubR, -1.5);
  shape.lineTo(2.6, -tailStub);
  shape.closePath();

  // Coaxial shaft hole
  const bore = new THREE.Path();
  bore.absarc(0, 0, boreR, 0, Math.PI * 2, true);
  shape.holes.push(bore);

  // Skeletonized central aperture
  const cutout = new THREE.Path();
  const cStart = hubR + 6;
  const cEnd = L * 0.72;
  const cHalf = maxHalfW * 0.42;
  cutout.moveTo(0, cStart);
  cutout.quadraticCurveTo(-cHalf, L * 0.3, 0, cEnd);
  cutout.quadraticCurveTo(cHalf, L * 0.3, 0, cStart);
  cutout.closePath();
  shape.holes.push(cutout);

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: spec.bladeThicknessMm,
    bevelEnabled: true,
    bevelThickness: 0.12,
    bevelSize: 0.1,
    bevelSegments: 1,
    curveSegments: 24,
  });
  geom.computeVertexNormals();
  return geom;
}

/**
 * Create slender high-contrast seconds hand needle pointing along +Y (117 mm forward).
 */
export function createSecondsHandGeometry(): THREE.BufferGeometry {
  const spec = HAND_SPECS.second;
  const L = spec.forwardLengthMm;
  const tailStub = 14;
  const boreR = spec.shaftDiameterMm * 0.5;

  const shape = new THREE.Shape();
  shape.moveTo(-1.3, -tailStub);
  shape.lineTo(-3.4, -2);
  shape.quadraticCurveTo(-3.4, 3.5, -1.65, 10);
  shape.lineTo(-0.32, L);
  shape.lineTo(0.32, L);
  shape.lineTo(1.65, 10);
  shape.quadraticCurveTo(3.4, 3.5, 3.4, -2);
  shape.lineTo(1.3, -tailStub);
  shape.closePath();

  const bore = new THREE.Path();
  bore.absarc(0, 0, boreR, 0, Math.PI * 2, true);
  shape.holes.push(bore);

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: spec.bladeThicknessMm,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.05,
    bevelSegments: 1,
    curveSegments: 16,
  });
  geom.computeVertexNormals();
  return geom;
}

/**
 * Create sculpted counterbalance tail mass mounted at -counterweightRadius along -Y.
 */
export function createCounterweightGeometry(
  kind: 'hour' | 'minute' | 'second'
): THREE.BufferGeometry {
  const spec = HAND_SPECS[kind];
  const tailR = spec.counterweightRadiusMm;
  const discR = kind === 'hour' ? 8.2 : kind === 'minute' ? 7.2 : 6.4;
  const neckHalf = kind === 'hour' ? 2.4 : kind === 'minute' ? 2.0 : 1.25;
  const neckStart = kind === 'second' ? -13 : -9;

  const shape = new THREE.Shape();
  // Connecting neck + circular/crescent brass weight centered at (0, -tailR)
  shape.moveTo(-neckHalf, neckStart);
  shape.lineTo(-neckHalf, -tailR + discR * 0.7);
  shape.absarc(0, -tailR, discR, Math.PI * 0.72, Math.PI * 2.28, false);
  shape.lineTo(neckHalf, neckStart);
  shape.closePath();

  // Precision lightening / aesthetic bore inside counterweight
  const hole = new THREE.Path();
  hole.absarc(0, -tailR, discR * 0.36, 0, Math.PI * 2, true);
  shape.holes.push(hole);

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: spec.bladeThicknessMm + 0.4,
    bevelEnabled: true,
    bevelThickness: 0.1,
    bevelSize: 0.08,
    bevelSegments: 1,
    curveSegments: 24,
  });
  geom.translate(0, 0, -0.2);
  geom.computeVertexNormals();
  return geom;
}
