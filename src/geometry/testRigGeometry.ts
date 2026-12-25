import * as THREE from 'three';
import { TEST_RIG_SPECS } from '../data/clockSpecifications';

/**
 * Create the TD-RIG-01 printable tolerance test rig baseplate (170 x 110 x 12 mm).
 * Includes R4 mm corner fillets, 4x 4.5 mm corner mounting holes,
 * 5.5 mm shaft through-holes, and 16.10 mm top/bottom 5 mm deep 625ZZ bearing pockets
 * separated by a 2 mm central shoulder.
 */
export function createTestRigBaseplateGeometry(): THREE.BufferGeometry {
  const W = TEST_RIG_SPECS.baseplateWidthMm; // 170
  const H = TEST_RIG_SPECS.baseplateHeightMm; // 110
  const r = TEST_RIG_SPECS.cornerRadiusMm; // 4
  const hw = W * 0.5;
  const hh = H * 0.5;

  // Center at (W/2, H/2) locally so coordinate checks map cleanly, then shift by (-hw, -hh)
  const roundedRect = (x0: number, y0: number, w: number, h: number, rad: number) => {
    const s = new THREE.Shape();
    s.moveTo(x0 + rad, y0);
    s.lineTo(x0 + w - rad, y0);
    s.quadraticCurveTo(x0 + w, y0, x0 + w, y0 + rad);
    s.lineTo(x0 + w, y0 + h - rad);
    s.quadraticCurveTo(x0 + w, y0 + h, x0 + w - rad, y0 + h);
    s.lineTo(x0 + rad, y0 + h);
    s.quadraticCurveTo(x0, y0 + h, x0, y0 + h - rad);
    s.lineTo(x0, y0 + rad);
    s.quadraticCurveTo(x0, y0, x0 + rad, y0);
    return s;
  };

  // Build 3 Z-slices:
  // Bottom 5 mm pocket layer (Z 0..5): 16.10 mm pocket holes
  // Central 2 mm shoulder layer (Z 5..7): 5.5 mm through-holes
  // Top 5 mm pocket layer (Z 7..12): 16.10 mm pocket holes
  const addCommonHoles = (shape: THREE.Shape, boreDia: number) => {
    for (const mh of TEST_RIG_SPECS.mountingHolesMm) {
      const h = new THREE.Path();
      h.absarc(mh.x - hw, mh.y - hh, TEST_RIG_SPECS.mountingHoleDiameterMm * 0.5, 0, Math.PI * 2, true);
      shape.holes.push(h);
    }
    const inH = new THREE.Path();
    inH.absarc(
      TEST_RIG_SPECS.inputCenterMm.x - hw,
      TEST_RIG_SPECS.inputCenterMm.y - hh,
      boreDia * 0.5,
      0,
      Math.PI * 2,
      true
    );
    shape.holes.push(inH);

    const outH = new THREE.Path();
    outH.absarc(
      TEST_RIG_SPECS.outputCenterMm.x - hw,
      TEST_RIG_SPECS.outputCenterMm.y - hh,
      boreDia * 0.5,
      0,
      Math.PI * 2,
      true
    );
    shape.holes.push(outH);
  };

  // Combine into stepped geometry (using top/mid/bot shapes merged cleanly)
  const botShape = roundedRect(-hw, -hh, W, H, r);
  addCommonHoles(botShape, TEST_RIG_SPECS.bearingPocketStartDiaMm);
  const bot = new THREE.ExtrudeGeometry(botShape, { depth: 5, bevelEnabled: false, curveSegments: 24 });

  const midShape = roundedRect(-hw, -hh, W, H, r);
  addCommonHoles(midShape, TEST_RIG_SPECS.throughHoleClearanceMm);
  const mid = new THREE.ExtrudeGeometry(midShape, { depth: 2, bevelEnabled: false, curveSegments: 24 });
  mid.translate(0, 0, 5);

  const topShape = roundedRect(-hw, -hh, W, H, r);
  addCommonHoles(topShape, TEST_RIG_SPECS.bearingPocketStartDiaMm);
  const top = new THREE.ExtrudeGeometry(topShape, { depth: 5, bevelEnabled: false, curveSegments: 24 });
  top.translate(0, 0, 7);

  // Merge buffers manually via BufferGeometryUtils or keep simple — let's merge via BufferGeometryUtils
  // (Imported lazily or inline)
  const totalCount =
    bot.attributes.position.count + mid.attributes.position.count + top.attributes.position.count;
  const positions = new Float32Array(totalCount * 3);
  const normals = new Float32Array(totalCount * 3);
  const parts = [bot, mid, top];
  let offset = 0;
  for (const part of parts) {
    const nonIdx = part.index ? part.toNonIndexed() : part;
    nonIdx.computeVertexNormals();
    part.dispose();
    if (nonIdx !== part) part.dispose();
  }

  // Simpler & guaranteed safe: use non-indexed positions directly
  const bNI = new THREE.ExtrudeGeometry(botShape, { depth: 5, bevelEnabled: false, curveSegments: 24 }).toNonIndexed();
  const mNI = new THREE.ExtrudeGeometry(midShape, { depth: 2, bevelEnabled: false, curveSegments: 24 }).toNonIndexed();
  mNI.translate(0, 0, 5);
  const tNI = new THREE.ExtrudeGeometry(topShape, { depth: 5, bevelEnabled: false, curveSegments: 24 }).toNonIndexed();
  tNI.translate(0, 0, 7);
  bNI.computeVertexNormals();
  mNI.computeVertexNormals();
  tNI.computeVertexNormals();

  void positions;
  void normals;

  const niParts = [bNI, mNI, tNI];
  const vertSum = niParts.reduce((s, g) => s + g.attributes.position.count, 0);
  const posArr = new Float32Array(vertSum * 3);
  const normArr = new Float32Array(vertSum * 3);
  offset = 0;
  for (const g of niParts) {
    posArr.set(g.attributes.position.array as Float32Array, offset * 3);
    normArr.set(g.attributes.normal.array as Float32Array, offset * 3);
    offset += g.attributes.position.count;
    g.dispose();
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(normArr, 3));
  return merged;
}

/**
 * Bearing-fit calibration coupon with 5 pockets: 15.9, 16.0, 16.1, 16.2, 16.3 mm.
 */
export function createCalibrationCouponGeometry(): THREE.BufferGeometry {
  const pockets = TEST_RIG_SPECS.calibrationCouponPocketsMm;
  const W = 120;
  const H = 30;
  const shape = new THREE.Shape();
  shape.moveTo(-W / 2, -H / 2);
  shape.lineTo(W / 2, -H / 2);
  shape.lineTo(W / 2, H / 2);
  shape.lineTo(-W / 2, H / 2);
  shape.closePath();

  pockets.forEach((dia, idx) => {
    const cx = -44 + idx * 22;
    const h = new THREE.Path();
    h.absarc(cx, 0, dia * 0.5, 0, Math.PI * 2, true);
    shape.holes.push(h);
  });

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: 6,
    bevelEnabled: false,
    curveSegments: 32,
  });
  geom.computeVertexNormals();
  return geom;
}
