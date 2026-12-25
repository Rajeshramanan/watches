import * as THREE from 'three';
import { CASE_SPECS } from '../data/clockSpecifications';

/**
 * Outer cylindrical case shell: 268 mm OD, 260 mm ID (4 mm wall), parametric Z range.
 */
export function createOuterCaseGeometry(zStartMm = -30, lengthMm = 135): THREE.BufferGeometry {
  const outerR = CASE_SPECS.outerCaseDiameterMm * 0.5; // 134
  const innerR = CASE_SPECS.internalCaseDiameterMm * 0.5; // 130

  const shape = new THREE.Shape();
  shape.absarc(0, 0, outerR, 0, Math.PI * 2, false);
  const hole = new THREE.Path();
  hole.absarc(0, 0, innerR, 0, Math.PI * 2, true);
  shape.holes.push(hole);

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: lengthMm,
    bevelEnabled: true,
    bevelThickness: 0.6,
    bevelSize: 0.4,
    bevelSegments: 2,
    curveSegments: 72,
  });
  geom.translate(0, 0, zStartMm);
  geom.computeVertexNormals();
  return geom;
}

/**
 * Stepped front bezel: 268 mm OD, 242 mm visible dial opening, 10 mm axial height.
 */
export function createFrontBezelGeometry(zStartMm = 97): THREE.BufferGeometry {
  const outerR = CASE_SPECS.outerCaseDiameterMm * 0.5; // 134
  const openR = CASE_SPECS.visibleDialOpeningMm * 0.5; // 121
  const midR = openR + 4.5;
  const h = CASE_SPECS.bezelHeightMm; // 10

  // Lathe profile around Y, rotated so axis is Z
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(openR, 0),
    new THREE.Vector2(outerR - 1.5, 0),
    new THREE.Vector2(outerR, 1.5),
    new THREE.Vector2(outerR, h - 2.2),
    new THREE.Vector2(midR, h),
    new THREE.Vector2(openR, h - 1.4),
    new THREE.Vector2(openR, 0),
  ];

  const geom = new THREE.LatheGeometry(pts, 80);
  geom.rotateX(Math.PI / 2);
  geom.translate(0, 0, zStartMm);
  geom.computeVertexNormals();
  return geom;
}

/**
 * Single curved tapered watch lug; placed at 4 corners for 310 mm lug-to-lug span.
 */
export function createSingleLugGeometry(
  xSign: 1 | -1,
  ySign: 1 | -1,
  zStartMm = 32,
  depthMm = 52
): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  const xBaseIn = 64 * xSign;
  const xBaseOut = 88 * xSign;
  const xTipIn = 68 * xSign;
  const xTipOut = 79 * xSign;
  const yStart = 104 * ySign;
  const yTip = 155 * ySign;

  if (xSign * ySign > 0) {
    shape.moveTo(xBaseIn, yStart);
    shape.lineTo(xBaseOut, yStart);
    shape.quadraticCurveTo(xBaseOut * 0.96, (yStart + yTip) * 0.5, xTipOut, yTip);
    shape.lineTo(xTipIn, yTip);
    shape.quadraticCurveTo(xTipIn * 0.99, (yStart + yTip) * 0.5, xBaseIn, yStart);
  } else {
    shape.moveTo(xBaseIn, yStart);
    shape.quadraticCurveTo(xTipIn * 0.99, (yStart + yTip) * 0.5, xTipIn, yTip);
    shape.lineTo(xTipOut, yTip);
    shape.quadraticCurveTo(xBaseOut * 0.96, (yStart + yTip) * 0.5, xBaseOut, yStart);
  }
  shape.closePath();

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: depthMm,
    bevelEnabled: true,
    bevelThickness: 2.0,
    bevelSize: 1.4,
    bevelSegments: 2,
    curveSegments: 16,
  });
  geom.translate(0, 0, zStartMm);
  geom.computeVertexNormals();
  return geom;
}

/**
 * Decorative fluted crown: 22 mm diameter, 15 mm axial length, mounted at 3 o'clock (+X = 134..149 mm).
 */
export function createFlutedCrownGeometry(zCenterMm = 50): THREE.BufferGeometry {
  const outerR = CASE_SPECS.crownDiameterMm * 0.5; // 11 mm
  const flutes = 24;
  const shape = new THREE.Shape();

  const steps = flutes * 4;
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    const wave = Math.cos(a * flutes);
    const r = outerR - 0.65 * (0.5 - 0.5 * wave);
    const x = r * Math.cos(a);
    const y = r * Math.sin(a);
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: CASE_SPECS.crownAxialLengthMm, // 15 mm
    bevelEnabled: true,
    bevelThickness: 0.9,
    bevelSize: 0.7,
    bevelSegments: 2,
  });
  geom.rotateY(Math.PI / 2);
  geom.translate(134, 0, zCenterMm);
  geom.computeVertexNormals();
  return geom;
}

/**
 * Rear housing cover plate with an open architectural exhibition window & keyhole mount rim.
 */
export function createRearCoverGeometry(zStartMm = -33): THREE.BufferGeometry {
  const outerR = CASE_SPECS.internalCaseDiameterMm * 0.5; // 130 mm
  const shape = new THREE.Shape();
  shape.absarc(0, 0, outerR, 0, Math.PI * 2, false);

  // Exhibition inspection aperture exposing motor, belt/gears, and PCB in Rear View
  const win = new THREE.Path();
  win.absarc(0, 0, 92, 0, Math.PI * 2, true);
  shape.holes.push(win);

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: 3,
    bevelEnabled: true,
    bevelThickness: 0.25,
    bevelSize: 0.25,
    bevelSegments: 1,
    curveSegments: 64,
  });
  geom.translate(0, 0, zStartMm);
  geom.computeVertexNormals();
  return geom;
}

function pointInsidePolygon(px: number, py: number, poly: Array<{ x: number; y: number }>): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x;
    const yi = poly[i].y;
    const xj = poly[j].x;
    const yj = poly[j].y;
    const intersect =
      yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

/**
 * Open-Heart dial plate using swept-envelope aperture contour (actually cut through the 3D dial mesh).
 */
export function createOpenHeartDialPlateGeometry(
  aperturePolygon: Array<{ x: number; y: number }>,
  zStartMm = 29
): THREE.BufferGeometry {
  const outerR = CASE_SPECS.dialRadiusMm; // 125 mm
  const shape = new THREE.Shape();
  shape.absarc(0, 0, outerR, 0, Math.PI * 2, false);

  const centerCoveredByAperture =
    aperturePolygon.length >= 3 && pointInsidePolygon(0, 0, aperturePolygon);

  if (!centerCoveredByAperture) {
    const centerHole = new THREE.Path();
    centerHole.absarc(0, 0, 7.0, 0, Math.PI * 2, true);
    shape.holes.push(centerHole);
  }

  if (aperturePolygon.length >= 3) {
    // Ensure clockwise winding for Three.js inner hole
    const cwPoly = THREE.ShapeUtils.isClockWise(
      aperturePolygon.map((p) => new THREE.Vector2(p.x, p.y))
    )
      ? aperturePolygon
      : [...aperturePolygon].reverse();
    const hole = new THREE.Path();
    cwPoly.forEach((p, idx) => {
      if (idx === 0) hole.moveTo(p.x, p.y);
      else hole.lineTo(p.x, p.y);
    });
    hole.closePath();
    shape.holes.push(hole);
  }

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: CASE_SPECS.dialThicknessMm,
    bevelEnabled: true,
    bevelThickness: 0.18,
    bevelSize: 0.18,
    bevelSegments: 2,
    curveSegments: 72,
  });
  geom.translate(0, 0, zStartMm);
  geom.computeVertexNormals();
  return geom;
}

/**
 * Fine metallic inner bezel trim lining the Open-Heart dial aperture.
 */
export function createOpenHeartApertureTrimGeometry(
  aperturePolygon: Array<{ x: number; y: number }>,
  zStartMm = 29,
  rimWidthMm = 1.4
): THREE.BufferGeometry {
  if (aperturePolygon.length < 3) {
    return new THREE.BufferGeometry();
  }
  const cx = aperturePolygon.reduce((s, p) => s + p.x, 0) / aperturePolygon.length;
  const cy = aperturePolygon.reduce((s, p) => s + p.y, 0) / aperturePolygon.length;

  const outerShape = new THREE.Shape();
  aperturePolygon.forEach((p, idx) => {
    const dx = p.x - cx;
    const dy = p.y - cy;
    const len = Math.hypot(dx, dy) || 1;
    const ox = p.x + (dx / len) * rimWidthMm;
    const oy = p.y + (dy / len) * rimWidthMm;
    if (idx === 0) outerShape.moveTo(ox, oy);
    else outerShape.lineTo(ox, oy);
  });
  outerShape.closePath();

  const innerHole = new THREE.Path();
  [...aperturePolygon].reverse().forEach((p, idx) => {
    if (idx === 0) innerHole.moveTo(p.x, p.y);
    else innerHole.lineTo(p.x, p.y);
  });
  innerHole.closePath();
  outerShape.holes.push(innerHole);

  const geom = new THREE.ExtrudeGeometry(outerShape, {
    depth: CASE_SPECS.dialThicknessMm + 0.5,
    bevelEnabled: true,
    bevelThickness: 0.2,
    bevelSize: 0.15,
    bevelSegments: 2,
  });
  geom.translate(0, 0, zStartMm - 0.1);
  geom.computeVertexNormals();
  return geom;
}

/**
 * Skeletonized dial plate variant exposing an expansive elliptical exhibition region.
 */
export function createSkeletonDialPlateGeometry(zStartMm = 29): THREE.BufferGeometry {
  const outerR = CASE_SPECS.dialRadiusMm; // 125 mm
  const shape = new THREE.Shape();
  shape.absarc(0, 0, outerR, 0, Math.PI * 2, false);

  const centerHole = new THREE.Path();
  centerHole.absarc(0, 0, 7.0, 0, Math.PI * 2, true);
  shape.holes.push(centerHole);

  const win = new THREE.Path();
  win.absellipse(26, -6, 62, 54, 0, Math.PI * 2, true, 0);
  shape.holes.push(win);

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: CASE_SPECS.dialThicknessMm,
    bevelEnabled: true,
    bevelThickness: 0.15,
    bevelSize: 0.15,
    bevelSegments: 1,
    curveSegments: 72,
  });
  geom.translate(0, 0, zStartMm);
  geom.computeVertexNormals();
  return geom;
}
