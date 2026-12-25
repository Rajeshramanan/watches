import * as THREE from 'three';
import { createHollowCylinderGeometry } from './bearingGeometry';

/**
 * Create a solid cylindrical steel shaft aligned along Z, starting at zStartMm.
 */
export function createSolidShaftGeometry(
  diameterMm: number,
  lengthMm: number,
  zStartMm = 0
): THREE.BufferGeometry {
  const geom = new THREE.CylinderGeometry(
    diameterMm * 0.5,
    diameterMm * 0.5,
    lengthMm,
    24
  );
  geom.rotateX(Math.PI / 2);
  geom.translate(0, 0, zStartMm + lengthMm * 0.5);
  geom.computeVertexNormals();
  return geom;
}

/**
 * Create hollow coaxial tube (minute 6/4 mm or hour 10/8 mm).
 */
export function createHollowShaftGeometry(
  innerDiameterMm: number,
  outerDiameterMm: number,
  lengthMm: number,
  zStartMm = 0
): THREE.BufferGeometry {
  return createHollowCylinderGeometry(innerDiameterMm, outerDiameterMm, lengthMm, zStartMm);
}
