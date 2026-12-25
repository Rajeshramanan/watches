import * as THREE from 'three';

export interface RoundGearOptions {
  teeth: number;
  moduleMm?: number;
  faceWidthMm?: number;
  boreDiameterMm?: number;
  pressureAngleDeg?: number;
  addSpokes?: boolean;
}

/**
 * Create a precision round involute-approximated spur gear BufferGeometry.
 * Rear face sits at Z = 0, front face at Z = faceWidthMm.
 * Tooth 0 is centered along +X (angle 0).
 */
export function createRoundGearGeometry(options: RoundGearOptions): THREE.BufferGeometry {
  const N = options.teeth;
  const m = options.moduleMm ?? 1.0;
  const faceWidth = options.faceWidthMm ?? 4.0;
  const boreR = (options.boreDiameterMm ?? 5.0) * 0.5;
  const alphaRad = ((options.pressureAngleDeg ?? 20) * Math.PI) / 180;

  const pitchR = (N * m) * 0.5;
  const addendum = m * 0.95;
  const dedendum = m * 1.18;
  const outerR = pitchR + addendum;
  const rootR = Math.max(boreR + 1.6, pitchR - dedendum);

  const pitchStep = (Math.PI * 2) / N;
  const halfToothAngle = pitchStep * 0.24;
  const tipHalfAngle = Math.max(pitchStep * 0.09, halfToothAngle - (addendum / pitchR) * Math.tan(alphaRad) * 0.72);
  const rootHalfAngle = Math.min(pitchStep * 0.37, halfToothAngle + (dedendum / pitchR) * Math.tan(alphaRad) * 0.65);

  const shape = new THREE.Shape();
  for (let i = 0; i < N; i++) {
    const a = i * pitchStep;
    const pts: Array<[number, number]> = [
      [rootR * Math.cos(a - pitchStep * 0.5), rootR * Math.sin(a - pitchStep * 0.5)],
      [rootR * Math.cos(a - rootHalfAngle), rootR * Math.sin(a - rootHalfAngle)],
      [pitchR * Math.cos(a - halfToothAngle), pitchR * Math.sin(a - halfToothAngle)],
      [outerR * Math.cos(a - tipHalfAngle), outerR * Math.sin(a - tipHalfAngle)],
      [outerR * Math.cos(a + tipHalfAngle), outerR * Math.sin(a + tipHalfAngle)],
      [pitchR * Math.cos(a + halfToothAngle), pitchR * Math.sin(a + halfToothAngle)],
      [rootR * Math.cos(a + rootHalfAngle), rootR * Math.sin(a + rootHalfAngle)],
    ];
    pts.forEach(([x, y], idx) => {
      if (i === 0 && idx === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    });
  }
  shape.closePath();

  // Shaft bore
  const bore = new THREE.Path();
  bore.absarc(0, 0, boreR, 0, Math.PI * 2, true);
  shape.holes.push(bore);

  // Lightening spokes for larger wheels (N >= 60)
  if (options.addSpokes !== false && N >= 60) {
    const spokeCount = N >= 80 ? 6 : 5;
    const innerHubR = Math.max(boreR + 4.5, 8.5);
    const outerRimR = rootR - 4.2;
    const spokeGapHalfAngle = (Math.PI / spokeCount) * 0.66;

    if (outerRimR > innerHubR + 4) {
      for (let s = 0; s < spokeCount; s++) {
        const a0 = (s * Math.PI * 2) / spokeCount - spokeGapHalfAngle;
        const a1 = (s * Math.PI * 2) / spokeCount + spokeGapHalfAngle;
        const cutout = new THREE.Path();
        cutout.moveTo(innerHubR * Math.cos(a0), innerHubR * Math.sin(a0));
        cutout.absarc(0, 0, innerHubR, a0, a1, false);
        cutout.lineTo(outerRimR * Math.cos(a1), outerRimR * Math.sin(a1));
        cutout.absarc(0, 0, outerRimR, a1, a0, true);
        cutout.closePath();
        shape.holes.push(cutout);
      }
    }
  }

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.5, faceWidth - 0.2),
    bevelEnabled: true,
    bevelThickness: 0.1,
    bevelSize: 0.08,
    bevelSegments: 1,
    curveSegments: 18,
  });
  geom.translate(0, 0, 0.1);
  geom.computeVertexNormals();
  return geom;
}

/**
 * Create a GT2 20-tooth timing pulley geometry (pitch diameter ~12.73 mm, bore 5 mm).
 */
export function createGt2PulleyGeometry(
  teeth = 20,
  beltWidthMm = 6,
  boreDiameterMm = 5
): THREE.BufferGeometry {
  const pitchR = (teeth * 2) / (Math.PI * 2); // ~6.366 mm
  const flangeR = pitchR + 2.2;
  const boreR = boreDiameterMm * 0.5;

  // Build pulley profile by merging cylindrical belt tooth body + two flanges
  // Using lathe profile around Y, then rotating to Z axis
  const halfW = beltWidthMm * 0.5;
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(boreR, -halfW - 2.5),
    new THREE.Vector2(flangeR, -halfW - 2.5),
    new THREE.Vector2(flangeR, -halfW - 0.6),
    new THREE.Vector2(pitchR, -halfW - 0.4),
    new THREE.Vector2(pitchR, halfW + 0.4),
    new THREE.Vector2(flangeR, halfW + 0.6),
    new THREE.Vector2(flangeR, halfW + 2.5),
    new THREE.Vector2(boreR, halfW + 2.5),
    new THREE.Vector2(boreR, -halfW - 2.5),
  ];

  const geom = new THREE.LatheGeometry(pts, 40);
  geom.rotateX(Math.PI / 2); // Align pulley axis to Z
  geom.computeVertexNormals();
  return geom;
}

/**
 * Create a closed-loop GT2 timing belt spanning two pulleys separated vertically by centerDistanceMm.
 * Local origin is midpoint between pulleys (or centered at bottom pulley if preferred — here centered at (0,0) and positioned at midpoint).
 */
export function createGt2BeltGeometry(
  pulleyPitchRadiusMm: number,
  centerDistanceMm: number,
  beltWidthMm = 6,
  beltThicknessMm = 1.4
): THREE.BufferGeometry {
  const rOut = pulleyPitchRadiusMm + beltThicknessMm * 0.5;
  const rIn = pulleyPitchRadiusMm - beltThicknessMm * 0.35;
  const halfCd = centerDistanceMm * 0.5;

  const shape = new THREE.Shape();
  shape.absarc(0, halfCd, rOut, 0, Math.PI, false);
  shape.lineTo(-rOut, -halfCd);
  shape.absarc(0, -halfCd, rOut, Math.PI, Math.PI * 2, false);
  shape.lineTo(rOut, halfCd);
  shape.closePath();

  const inner = new THREE.Path();
  inner.absarc(0, halfCd, rIn, 0, Math.PI, false);
  inner.lineTo(-rIn, -halfCd);
  inner.absarc(0, -halfCd, rIn, Math.PI, Math.PI * 2, false);
  inner.lineTo(rIn, halfCd);
  inner.closePath();
  shape.holes.push(inner);

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: beltWidthMm,
    bevelEnabled: false,
    curveSegments: 32,
  });
  geom.translate(0, 0, -beltWidthMm * 0.5);
  geom.computeVertexNormals();
  return geom;
}
