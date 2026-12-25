import * as THREE from 'three';
import { BACKPLATE_SPECS, CASE_SPECS } from '../data/clockSpecifications';
import { SHAFT_COORDINATES, STANDOFF_POSITIONS_MM } from '../data/assemblyCoordinates';
import { AXIAL_STACKUP } from '../data/stackup';

/**
 * Create the 208 x 208 x 6 mm main bearing backplate with 34 x 34 mm corner chamfers,
 * shaft bores, standoff holes, and 4 mm structural reinforcement ribs.
 * Rear surface lies at Z = 0, front surface at Z = 6 mm.
 */
export function createMainBackplateGeometry(): THREE.BufferGeometry {
  const halfW = BACKPLATE_SPECS.widthMm * 0.5; // 104
  const halfH = BACKPLATE_SPECS.heightMm * 0.5; // 104
  const ch = BACKPLATE_SPECS.cornerChamferMm; // 34

  const shape = new THREE.Shape();
  shape.moveTo(-halfW + ch, -halfH);
  shape.lineTo(halfW - ch, -halfH);
  shape.lineTo(halfW, -halfH + ch);
  shape.lineTo(halfW, halfH - ch);
  shape.lineTo(halfW - ch, halfH);
  shape.lineTo(-halfW + ch, halfH);
  shape.lineTo(-halfW, halfH - ch);
  shape.lineTo(-halfW, -halfH + ch);
  shape.closePath();

  // Bore holes for all shaft axes
  const shaftBores: Array<{ x: number; y: number; r: number }> = [
    { x: SHAFT_COORDINATES.C.xMm, y: SHAFT_COORDINATES.C.yMm, r: 9.5 }, // 6800ZZ / coaxial pass
    { x: SHAFT_COORDINATES.S.xMm, y: SHAFT_COORDINATES.S.yMm, r: 8.0 }, // 625ZZ pocket
    { x: SHAFT_COORDINATES.M.xMm, y: SHAFT_COORDINATES.M.yMm, r: 8.0 },
    { x: SHAFT_COORDINATES.H.xMm, y: SHAFT_COORDINATES.H.yMm, r: 8.0 },
    { x: SHAFT_COORDINATES.A.xMm, y: SHAFT_COORDINATES.A.yMm, r: 8.0 },
    { x: SHAFT_COORDINATES.B.xMm, y: SHAFT_COORDINATES.B.yMm, r: 8.0 },
    { x: SHAFT_COORDINATES.D.xMm, y: SHAFT_COORDINATES.D.yMm, r: 8.0 },
    { x: SHAFT_COORDINATES.E.xMm, y: SHAFT_COORDINATES.E.yMm, r: 8.0 },
    { x: SHAFT_COORDINATES.MOTOR.xMm, y: SHAFT_COORDINATES.MOTOR.yMm, r: 11.15 }, // 22.3mm pilot
  ];

  for (const bore of shaftBores) {
    const hole = new THREE.Path();
    hole.absarc(bore.x, bore.y, bore.r, 0, Math.PI * 2, true);
    shape.holes.push(hole);
  }

  // Structural standoff holes
  for (const st of STANDOFF_POSITIONS_MM) {
    const hole = new THREE.Path();
    hole.absarc(st.xMm, st.yMm, 2.25, 0, Math.PI * 2, true);
    shape.holes.push(hole);
  }

  // Weight-reduction architectural windows in lower corners
  const windows: Array<[number, number, number]> = [
    [-68, -68, 16],
    [0, -70, 18],
    [-70, 56, 12],
  ];
  for (const [wx, wy, wr] of windows) {
    const hole = new THREE.Path();
    hole.absarc(wx, wy, wr, 0, Math.PI * 2, true);
    shape.holes.push(hole);
  }

  const plate = new THREE.ExtrudeGeometry(shape, {
    depth: BACKPLATE_SPECS.thicknessMm,
    bevelEnabled: true,
    bevelThickness: 0.25,
    bevelSize: 0.2,
    bevelSegments: 1,
    curveSegments: 24,
  });
  plate.computeVertexNormals();
  return plate;
}

/**
 * Create a bearing bridge spider geometry spanning key shafts & standoffs at a given Z-thickness.
 */
export function createBearingBridgeGeometry(
  thicknessMm = 5,
  bridgeType: 'reduction' | 'elliptical' | 'front' = 'elliptical'
): THREE.BufferGeometry {
  const shape = new THREE.Shape();

  if (bridgeType === 'front') {
    // Coaxial front bearing support spider connecting C to 4 standoffs
    shape.moveTo(-100, -72);
    shape.lineTo(-92, -72);
    shape.lineTo(-8, -14);
    shape.lineTo(8, -14);
    shape.lineTo(92, -72);
    shape.lineTo(100, -72);
    shape.lineTo(100, -64);
    shape.lineTo(14, -8);
    shape.lineTo(14, 8);
    shape.lineTo(100, 64);
    shape.lineTo(100, 72);
    shape.lineTo(92, 72);
    shape.lineTo(8, 14);
    shape.lineTo(-8, 14);
    shape.lineTo(-92, 72);
    shape.lineTo(-100, 72);
    shape.lineTo(-100, 64);
    shape.lineTo(-14, 8);
    shape.lineTo(-14, -8);
    shape.lineTo(-100, -64);
    shape.closePath();

    const cHole = new THREE.Path();
    cHole.absarc(0, 0, 9.5, 0, Math.PI * 2, true);
    shape.holes.push(cHole);
  } else {
    // Octagonal perimeter ring / spider bridge clearing gears while supporting C, S, M, H
    const outerR = bridgeType === 'reduction' ? 98 : 82;
    const innerR = bridgeType === 'reduction' ? 76 : 64;
    shape.absarc(0, 0, outerR, 0, Math.PI * 2, false);

    // Bridge crossbar from H(-62.58,0) through C(0,0) to S(+62.58,0) and vertical arm to M(0,+62.58)
    // Implemented as two large cutout D-windows below and semi-windows above
    const botCut = new THREE.Path();
    botCut.absarc(0, -14, innerR * 0.72, Math.PI * 1.05, Math.PI * 1.95, false);
    botCut.closePath();
    shape.holes.push(botCut);

    const topLeftCut = new THREE.Path();
    topLeftCut.absarc(-34, 34, 21, 0, Math.PI * 2, true);
    shape.holes.push(topLeftCut);

    const topRightCut = new THREE.Path();
    topRightCut.absarc(34, 34, 21, 0, Math.PI * 2, true);
    shape.holes.push(topRightCut);

    const bores = [
      { x: 0, y: 0, r: 8.5 },
      { x: SHAFT_COORDINATES.S.xMm, y: 0, r: 8.0 },
      { x: 0, y: SHAFT_COORDINATES.M.yMm, r: 8.0 },
      { x: SHAFT_COORDINATES.H.xMm, y: 0, r: 8.0 },
    ];
    for (const b of bores) {
      const h = new THREE.Path();
      h.absarc(b.x, b.y, b.r, 0, Math.PI * 2, true);
      shape.holes.push(h);
    }
  }

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: thicknessMm,
    bevelEnabled: true,
    bevelThickness: 0.15,
    bevelSize: 0.12,
    bevelSegments: 1,
    curveSegments: 24,
  });
  geom.computeVertexNormals();
  return geom;
}

/**
 * Create the 4-mm thick structural reinforcement rib lattice on the backplate rear/front rim.
 */
export function createBackplateRibsGeometry(): THREE.BufferGeometry {
  const halfW = BACKPLATE_SPECS.widthMm * 0.5;
  const halfH = BACKPLATE_SPECS.heightMm * 0.5;
  const ch = BACKPLATE_SPECS.cornerChamferMm;
  const inset = 8;

  const shape = new THREE.Shape();
  shape.moveTo(-halfW + ch, -halfH);
  shape.lineTo(halfW - ch, -halfH);
  shape.lineTo(halfW, -halfH + ch);
  shape.lineTo(halfW, halfH - ch);
  shape.lineTo(halfW - ch, halfH);
  shape.lineTo(-halfW + ch, halfH);
  shape.lineTo(-halfW, halfH - ch);
  shape.lineTo(-halfW, -halfH + ch);
  shape.closePath();

  const inner = new THREE.Path();
  inner.moveTo(-halfW + ch + inset * 0.5, -halfH + inset);
  inner.lineTo(halfW - ch - inset * 0.5, -halfH + inset);
  inner.lineTo(halfW - inset, -halfH + ch + inset * 0.5);
  inner.lineTo(halfW - inset, halfH - ch - inset * 0.5);
  inner.lineTo(halfW - ch - inset * 0.5, halfH - inset);
  inner.lineTo(-halfW + ch + inset * 0.5, halfH - inset);
  inner.lineTo(-halfW + inset, halfH - ch - inset * 0.5);
  inner.lineTo(-halfW + inset, -halfH + ch + inset * 0.5);
  inner.closePath();
  shape.holes.push(inner);

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: BACKPLATE_SPECS.ribThicknessMm,
    bevelEnabled: false,
  });
  geom.computeVertexNormals();
  return geom;
}

/**
 * Compact rectangular-chamfered backplate for Option B TD-02 Hybrid (164 x 136 x 5 mm).
 */
export function createHybridBackplateGeometry(): THREE.BufferGeometry {
  const w = 164;
  const h = 136;
  const hw = w * 0.5;
  const hh = h * 0.5;
  const ch = 16;

  const shape = new THREE.Shape();
  shape.moveTo(-hw + ch, -hh);
  shape.lineTo(hw - ch, -hh);
  shape.lineTo(hw, -hh + ch);
  shape.lineTo(hw, hh - ch);
  shape.lineTo(hw - ch, hh);
  shape.lineTo(-hw + ch, hh);
  shape.lineTo(-hw, hh - ch);
  shape.lineTo(-hw, -hh + ch);
  shape.closePath();

  const bores = [
    { x: 0, y: 0, r: 9.5 },
    { x: 62.584, y: 0, r: 8.0 },
    { x: 0, y: 32, r: 5.5 },
    { x: -40, y: 0, r: 5.5 },
  ];
  for (const b of bores) {
    const hole = new THREE.Path();
    hole.absarc(b.x, b.y, b.r, 0, Math.PI * 2, true);
    shape.holes.push(hole);
  }

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: 5,
    bevelEnabled: true,
    bevelThickness: 0.2,
    bevelSize: 0.2,
    bevelSegments: 1,
    curveSegments: 24,
  });
  geom.computeVertexNormals();
  return geom;
}

/**
 * Slim circular datum backplate for Option C TD-03 Electronic (Ø132 x 4 mm).
 */
export function createElectronicBackplateGeometry(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.absarc(0, 0, 66, 0, Math.PI * 2, false);

  const bores = [
    { x: 0, y: 0, r: 9.5 },
    { x: 30, y: 0, r: 5.5 },
    { x: -20, y: 34.641, r: 5.5 },
    { x: -20, y: -34.641, r: 5.5 },
  ];
  for (const b of bores) {
    const hole = new THREE.Path();
    hole.absarc(b.x, b.y, b.r, 0, Math.PI * 2, true);
    shape.holes.push(hole);
  }

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: 4,
    bevelEnabled: true,
    bevelThickness: 0.15,
    bevelSize: 0.15,
    bevelSegments: 1,
    curveSegments: 48,
  });
  geom.computeVertexNormals();
  return geom;
}

/**
 * Visible curved front horological movement bridge spanning C (0,0) to S (CD*cos(a), CD*sin(a))
 * at Z = 24..28 mm, supporting front coaxial & elliptical input bearings while leaving the gear mesh exposed.
 */
export function createFrontMovementBridgeGeometry(
  centreDistanceMm: number,
  alphaDeg: number,
  thicknessMm = 4.0
): THREE.BufferGeometry {
  const cd = centreDistanceMm;
  // Build bridge in local frame along +X from 0 to cd, arched slightly upward (+Y) so the central tooth contact zone (y=0) remains unobstructed!
  const archY = 19;
  const shape = new THREE.Shape();

  // Outer perimeter sweeping around C (0,0) -> arched upper spine -> around S (cd,0) -> concave lower waist
  shape.absarc(0, 0, 9.5, Math.PI * 0.45, Math.PI * 1.65, false);
  shape.quadraticCurveTo(cd * 0.5, 4.5, cd - 7.5, -6.5);
  shape.absarc(cd, 0, 8.8, -Math.PI * 0.72, Math.PI * 0.55, false);
  shape.quadraticCurveTo(cd * 0.5, archY + 9.0, 4.0, 8.6);
  shape.closePath();

  // Bearing bores at C (0,0) for 6800ZZ/623ZZ housing & S (cd,0) for 625ZZ
  const boreC = new THREE.Path();
  boreC.absarc(0, 0, 5.2, 0, Math.PI * 2, true);
  shape.holes.push(boreC);

  const boreS = new THREE.Path();
  boreS.absarc(cd, 0, 2.8, 0, Math.PI * 2, true);
  shape.holes.push(boreS);

  // Skeletonized triangular/curved window in the bridge arch
  const archCut = new THREE.Path();
  archCut.moveTo(14, 7.5);
  archCut.quadraticCurveTo(cd * 0.5, archY + 2.5, cd - 13, 6.8);
  archCut.quadraticCurveTo(cd * 0.5, archY - 4.0, 14, 7.5);
  archCut.closePath();
  shape.holes.push(archCut);

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: thicknessMm,
    bevelEnabled: true,
    bevelThickness: 0.22,
    bevelSize: 0.18,
    bevelSegments: 2,
    curveSegments: 28,
  });
  geom.rotateZ((alphaDeg * Math.PI) / 180);
  geom.computeVertexNormals();
  return geom;
}

/**
 * Recessed dark exhibition chamber wall separating front elliptical bay (Z>=17) from concealed H/M drives (Z<=11).
 */
export function createChamberPartitionGeometry(
  sxMm: number,
  syMm: number,
  thicknessMm = 4.0
): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.absarc(0, 0, 118, 0, Math.PI * 2, false);

  const boreC = new THREE.Path();
  boreC.absarc(0, 0, 8.5, 0, Math.PI * 2, true);
  shape.holes.push(boreC);

  const boreS = new THREE.Path();
  boreS.absarc(sxMm, syMm, 3.0, 0, Math.PI * 2, true);
  shape.holes.push(boreS);

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: thicknessMm,
    bevelEnabled: false,
    curveSegments: 48,
  });
  geom.computeVertexNormals();
  return geom;
}

export { CASE_SPECS, AXIAL_STACKUP };
