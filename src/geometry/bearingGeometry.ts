import * as THREE from 'three';

/**
 * Create a shielded ball bearing geometry (outer race, inner race, shield web)
 * aligned along the Z axis, spanning Z = 0 to Z = widthMm.
 */
export function createBearingGeometry(
  boreMm: number,
  odMm: number,
  widthMm: number
): THREE.BufferGeometry {
  const boreR = boreMm * 0.5;
  const outerR = odMm * 0.5;
  const radialSpan = outerR - boreR;
  const innerRaceOuterR = boreR + radialSpan * 0.28;
  const outerRaceInnerR = outerR - radialSpan * 0.28;

  // Cross-section profile around Y rotated to Z axis
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(boreR, 0),
    new THREE.Vector2(innerRaceOuterR, 0),
    new THREE.Vector2(innerRaceOuterR, widthMm * 0.16),
    new THREE.Vector2(outerRaceInnerR, widthMm * 0.16),
    new THREE.Vector2(outerRaceInnerR, 0),
    new THREE.Vector2(outerR, 0),
    new THREE.Vector2(outerR, widthMm),
    new THREE.Vector2(outerRaceInnerR, widthMm),
    new THREE.Vector2(outerRaceInnerR, widthMm * 0.84),
    new THREE.Vector2(innerRaceOuterR, widthMm * 0.84),
    new THREE.Vector2(innerRaceOuterR, widthMm),
    new THREE.Vector2(boreR, widthMm),
    new THREE.Vector2(boreR, 0),
  ];

  const geom = new THREE.LatheGeometry(pts, 32);
  geom.rotateX(Math.PI / 2);
  geom.computeVertexNormals();
  return geom;
}

/**
 * Create hollow sleeve bushing or PTFE thrust washer aligned along Z (0 to lengthMm).
 */
export function createHollowCylinderGeometry(
  idMm: number,
  odMm: number,
  lengthMm: number,
  zStart = 0
): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.absarc(0, 0, odMm * 0.5, 0, Math.PI * 2, false);
  if (idMm > 0.05) {
    const hole = new THREE.Path();
    hole.absarc(0, 0, idMm * 0.5, 0, Math.PI * 2, true);
    shape.holes.push(hole);
  }
  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: lengthMm,
    bevelEnabled: true,
    bevelThickness: Math.min(0.15, lengthMm * 0.12),
    bevelSize: 0.08,
    bevelSegments: 1,
    curveSegments: 32,
  });
  geom.translate(0, 0, zStart);
  geom.computeVertexNormals();
  return geom;
}
