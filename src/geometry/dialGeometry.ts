import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { CASE_SPECS } from '../data/clockSpecifications';
import {
  computeDialMarkers,
  computeDialTicks,
  degToRad,
  transformAngleRad,
} from '../simulation/clockMath';

/**
 * Create the 250 mm diameter, 3 mm thick dial plate (Z = 89 to 92 mm).
 * Includes central 14 mm bore for coaxial shaft stack.
 */
export function createDialPlateGeometry(zStartMm = 89): THREE.BufferGeometry {
  const outerR = CASE_SPECS.dialRadiusMm; // 125 mm
  const shape = new THREE.Shape();
  shape.absarc(0, 0, outerR, 0, Math.PI * 2, false);

  const centerHole = new THREE.Path();
  centerHole.absarc(0, 0, 7.0, 0, Math.PI * 2, true);
  shape.holes.push(centerHole);

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: CASE_SPECS.dialThicknessMm, // 3 mm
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

/**
 * Create the 60 dilated tick marks + outer minute track ring as a single merged 3D geometry.
 */
export function createDialTrackGeometry(eccentricity: number, zStartMm = 92.0): THREE.BufferGeometry {
  const ticks = computeDialTicks(eccentricity);
  const parts: THREE.BufferGeometry[] = [];

  for (const tick of ticks) {
    const theta = tick.dilatedAngleRad;
    const is12 = tick.index === 0;
    const is6 = tick.index === 30;
    const isHour = tick.isMajorHour;

    const rOuter = 117.0;
    const len = is12 || is6 ? 11.5 : isHour ? 8.5 : 4.2;
    const halfW = is12 || is6 ? 1.15 : isHour ? 0.85 : 0.42;
    const rInner = rOuter - len;

    // Direction from center: (sin(theta), cos(theta)) for clockwise 0 = +Y
    const ux = Math.sin(theta);
    const uy = Math.cos(theta);
    const nx = uy;
    const ny = -ux;

    const shape = new THREE.Shape();
    shape.moveTo(rInner * ux - halfW * nx, rInner * uy - halfW * ny);
    shape.lineTo(rOuter * ux - halfW * nx, rOuter * uy - halfW * ny);
    shape.lineTo(rOuter * ux + halfW * nx, rOuter * uy + halfW * ny);
    shape.lineTo(rInner * ux + halfW * nx, rInner * uy + halfW * ny);
    shape.closePath();

    const extrude = new THREE.ExtrudeGeometry(shape, {
      depth: 0.35,
      bevelEnabled: false,
    });
    parts.push(extrude);
  }

  // Fine perimeter chapter ring at R = 118.2 mm
  const ring = new THREE.RingGeometry(117.7, 118.4, 96);
  const ringShape = new THREE.Shape();
  ringShape.absarc(0, 0, 118.4, 0, Math.PI * 2, false);
  const ringHole = new THREE.Path();
  ringHole.absarc(0, 0, 117.7, 0, Math.PI * 2, true);
  ringShape.holes.push(ringHole);
  ring.dispose();

  const ringExtrude = new THREE.ExtrudeGeometry(ringShape, {
    depth: 0.25,
    bevelEnabled: false,
    curveSegments: 72,
  });
  parts.push(ringExtrude);

  const merged = mergeGeometries(parts, false);
  parts.forEach((p) => p.dispose());
  merged.translate(0, 0, zStartMm);
  merged.computeVertexNormals();
  return merged;
}

// ============================================================================
// NON-LINEAR WARPED SERIF TYPOGRAPHY
// ============================================================================

type UVPoint = [number, number];

interface StrokeDef {
  pts: UVPoint[];
  halfWidth: number;
  serifStart?: number; // horizontal serif half-width at start
  serifEnd?: number;   // horizontal serif half-width at end
}

/**
 * High-contrast horological serif glyph definitions in normalized character box
 * u in [-0.5, 0.5], v in [-0.5, 0.5] (+v is top of character).
 */
const GLYPH_STROKES: Record<string, StrokeDef[]> = {
  '1': [
    { pts: [[0.04, -0.48], [0.04, 0.48]], halfWidth: 0.085, serifStart: 0.22 },
    { pts: [[-0.22, 0.30], [0.04, 0.48]], halfWidth: 0.06 },
  ],
  '2': [
    { pts: [[-0.30, 0.24], [-0.18, 0.44], [0.04, 0.48], [0.24, 0.40], [0.30, 0.22], [0.20, 0.02], [-0.30, -0.44], [0.32, -0.44]], halfWidth: 0.075, serifEnd: 0.14 },
  ],
  '3': [
    { pts: [[-0.26, 0.34], [-0.04, 0.48], [0.20, 0.44], [0.28, 0.26], [0.16, 0.06], [-0.08, 0.02]], halfWidth: 0.072 },
    { pts: [[-0.08, 0.02], [0.20, -0.04], [0.32, -0.24], [0.20, -0.44], [-0.06, -0.48], [-0.30, -0.34]], halfWidth: 0.075 },
  ],
  '4': [
    { pts: [[0.18, -0.48], [0.18, 0.48]], halfWidth: 0.082, serifStart: 0.20 },
    { pts: [[0.18, 0.48], [-0.34, -0.16], [0.36, -0.16]], halfWidth: 0.065 },
  ],
  '5': [
    { pts: [[0.28, 0.45], [-0.24, 0.45], [-0.26, 0.06], [0.08, 0.10], [0.28, -0.06], [0.30, -0.28], [0.12, -0.46], [-0.16, -0.46], [-0.30, -0.32]], halfWidth: 0.074 },
  ],
  '6': [
    // Sweeping upper hook + closed wide lower bowl for dramatic crescent clarity
    { pts: [[0.24, 0.40], [0.02, 0.48], [-0.22, 0.34], [-0.34, 0.04], [-0.32, -0.28], [-0.12, -0.46], [0.16, -0.46], [0.34, -0.26], [0.30, -0.02], [0.08, 0.10], [-0.20, 0.04], [-0.32, -0.12]], halfWidth: 0.076 },
  ],
  '7': [
    { pts: [[-0.32, 0.45], [0.32, 0.45], [-0.12, -0.48]], halfWidth: 0.076, serifEnd: 0.16 },
  ],
  '8': [
    { pts: [[0.0, 0.02], [-0.24, 0.16], [-0.24, 0.36], [0.0, 0.48], [0.24, 0.36], [0.24, 0.16], [0.0, 0.02], [-0.28, -0.16], [-0.28, -0.36], [0.0, -0.48], [0.28, -0.36], [0.28, -0.16], [0.0, 0.02]], halfWidth: 0.07 },
  ],
  '9': [
    { pts: [[-0.24, -0.40], [-0.02, -0.48], [0.22, -0.34], [0.34, -0.04], [0.32, 0.28], [0.12, 0.46], [-0.16, 0.46], [-0.34, 0.26], [-0.30, 0.02], [-0.08, -0.10], [0.20, -0.04], [0.32, 0.12]], halfWidth: 0.075 },
  ],
  '0': [
    { pts: [[0.0, 0.48], [0.24, 0.38], [0.32, 0.0], [0.24, -0.38], [0.0, -0.48], [-0.24, -0.38], [-0.32, 0.0], [-0.24, 0.38], [0.0, 0.48]], halfWidth: 0.076 },
  ],
  // Wordmark letters: TIME DILATION
  T: [
    { pts: [[-0.38, 0.44], [0.38, 0.44]], halfWidth: 0.07 },
    { pts: [[0.0, 0.44], [0.0, -0.46]], halfWidth: 0.08, serifEnd: 0.18 },
  ],
  I: [
    { pts: [[0.0, 0.44], [0.0, -0.44]], halfWidth: 0.085, serifStart: 0.20, serifEnd: 0.20 },
  ],
  M: [
    { pts: [[-0.36, -0.46], [-0.36, 0.44], [0.0, -0.08], [0.36, 0.44], [0.36, -0.46]], halfWidth: 0.072 },
  ],
  E: [
    { pts: [[0.30, 0.44], [-0.28, 0.44], [-0.28, -0.44], [0.32, -0.44]], halfWidth: 0.072 },
    { pts: [[-0.28, 0.0], [0.20, 0.0]], halfWidth: 0.068 },
  ],
  D: [
    { pts: [[-0.30, -0.44], [-0.30, 0.44], [0.06, 0.44], [0.30, 0.24], [0.32, 0.0], [0.30, -0.24], [0.06, -0.44], [-0.30, -0.44]], halfWidth: 0.072 },
  ],
  L: [
    { pts: [[-0.26, 0.44], [-0.26, -0.44], [0.32, -0.44]], halfWidth: 0.075 },
  ],
  A: [
    { pts: [[-0.34, -0.46], [0.0, 0.46], [0.34, -0.46]], halfWidth: 0.075 },
    { pts: [[-0.20, -0.10], [0.20, -0.10]], halfWidth: 0.062 },
  ],
  O: [
    { pts: [[0.0, 0.46], [0.26, 0.34], [0.34, 0.0], [0.26, -0.34], [0.0, -0.46], [-0.26, -0.34], [-0.34, 0.0], [-0.26, 0.34], [0.0, 0.46]], halfWidth: 0.075 },
  ],
  N: [
    { pts: [[-0.30, -0.46], [-0.30, 0.46], [0.30, -0.46], [0.30, 0.46]], halfWidth: 0.072 },
  ],
};

/**
 * Convert a polyline stroke into a clean closed polygon ribbon in (u, v) space,
 * finely subdivided so polar warping curves smoothly along the dial perimeter.
 */
function buildRibbonPolygonUV(stroke: StrokeDef): UVPoint[] {
  // Subdivide polyline first for smooth curves around the polar arc
  const dense: UVPoint[] = [];
  const segSubdivs = 6;
  for (let i = 0; i < stroke.pts.length - 1; i++) {
    const [u0, v0] = stroke.pts[i];
    const [u1, v1] = stroke.pts[i + 1];
    for (let s = 0; s < segSubdivs; s++) {
      const t = s / segSubdivs;
      dense.push([u0 + (u1 - u0) * t, v0 + (v1 - v0) * t]);
    }
  }
  dense.push(stroke.pts[stroke.pts.length - 1]);

  const left: UVPoint[] = [];
  const right: UVPoint[] = [];
  const hw = stroke.halfWidth;

  for (let i = 0; i < dense.length; i++) {
    const pPrev = dense[Math.max(0, i - 1)];
    const pNext = dense[Math.min(dense.length - 1, i + 1)];
    let du = pNext[0] - pPrev[0];
    let dv = pNext[1] - pPrev[1];
    const len = Math.hypot(du, dv) || 1;
    du /= len;
    dv /= len;
    // Left normal (-dv, du)
    const nu = -dv;
    const nv = du;
    left.push([dense[i][0] + nu * hw, dense[i][1] + nv * hw]);
    right.push([dense[i][0] - nu * hw, dense[i][1] - nv * hw]);
  }

  return [...left, ...right.reverse()];
}

function addSerifCaps(stroke: StrokeDef): UVPoint[][] {
  const polys: UVPoint[][] = [buildRibbonPolygonUV(stroke)];
  if (stroke.serifStart) {
    const [u0, v0] = stroke.pts[0];
    const s = stroke.serifStart;
    polys.push(
      buildRibbonPolygonUV({
        pts: [
          [u0 - s, v0],
          [u0 + s, v0],
        ],
        halfWidth: 0.036,
      })
    );
  }
  if (stroke.serifEnd) {
    const [u1, v1] = stroke.pts[stroke.pts.length - 1];
    const s = stroke.serifEnd;
    polys.push(
      buildRibbonPolygonUV({
        pts: [
          [u1 - s, v1],
          [u1 + s, v1],
        ],
        halfWidth: 0.036,
      })
    );
  }
  return polys;
}

/**
 * Warp a UV point into dial XY coordinates using the exact Time Dilation polar transformation.
 */
function mapUVToDialXY(
  u: number,
  v: number,
  phiCenterRad: number,
  nominalAngularSpanRad: number,
  rMidMm: number,
  radialHeightMm: number,
  eccentricity: number,
  flipBottom: boolean
): [number, number] {
  const uEff = flipBottom ? -u : u;
  const vEff = flipBottom ? -v : v;

  const phi = phiCenterRad + uEff * nominalAngularSpanRad;
  const theta = transformAngleRad(phi, eccentricity);
  const r = rMidMm + vEff * radialHeightMm;
  return [r * Math.sin(theta), r * Math.cos(theta)];
}

/**
 * Generate the complete 3D non-linearly warped numerals + curved "TIME DILATION" wordmark.
 */
export function createWarpedDialNumeralsGeometry(
  eccentricity: number,
  zStartMm = 92.0
): THREE.BufferGeometry {
  const markers = computeDialMarkers(eccentricity);
  const parts: THREE.BufferGeometry[] = [];

  for (const m of markers) {
    const label = m.label;
    const phiCenterRad = degToRad(m.normalAngleDeg);
    const isBottom = m.marker === 5 || m.marker === 6 || m.marker === 7;
    const isSix = m.marker === 6;
    const isTwelve = m.marker === 12;

    // Nominal pre-warp angular slot: 6 gets extra sweep to accentuate the crescent distortion
    const nominalSpanDeg = isSix ? 24.5 : isTwelve ? 17.0 : label.length === 2 ? 17.5 : 13.0;
    const nominalSpanRad = degToRad(nominalSpanDeg);

    const rMid = isSix ? 88.5 : 93.0;
    const radialHeight = isTwelve ? 24.0 : isSix ? 23.0 : 21.0;

    // Lay out 1 or 2 characters horizontally inside [-0.5, 0.5]
    const chars = label.split('');
    chars.forEach((ch, idx) => {
      const strokes = GLYPH_STROKES[ch];
      if (!strokes) return;
      const charCount = chars.length;
      const uScale = charCount === 2 ? 0.44 : 0.86;
      const uOffset = charCount === 2 ? (idx === 0 ? -0.25 : 0.25) : 0;

      for (const stroke of strokes) {
        const polys = addSerifCaps(stroke);
        for (const poly of polys) {
          const shape = new THREE.Shape();
          poly.forEach(([u, v], ptIdx) => {
            const [x, y] = mapUVToDialXY(
              u * uScale + uOffset,
              v,
              phiCenterRad,
              nominalSpanRad,
              rMid,
              radialHeight,
              eccentricity,
              isBottom
            );
            if (ptIdx === 0) shape.moveTo(x, y);
            else shape.lineTo(x, y);
          });
          shape.closePath();

          const g = new THREE.ExtrudeGeometry(shape, {
            depth: 0.55,
            bevelEnabled: true,
            bevelThickness: 0.08,
            bevelSize: 0.06,
            bevelSegments: 1,
          });
          parts.push(g);
        }
      }
    });
  }

  // Curved "TIME DILATION" wordmark centered above the elongated 6 (at theta = 180 deg, r = 56 mm)
  const wordmark = 'TIME DILATION';
  const wmTotalArcDeg = 76;
  const wmR = 57.5;
  const wmHeight = 5.4;
  const wmStartDeg = 180 + wmTotalArcDeg * 0.5;
  const wmStepDeg = wmTotalArcDeg / (wordmark.length - 1);

  for (let i = 0; i < wordmark.length; i++) {
    const ch = wordmark[i];
    if (ch === ' ') continue;
    const strokes = GLYPH_STROKES[ch];
    if (!strokes) continue;

    // Place letters left-to-right along bottom arc (decreasing clockwise angle from 218° to 142°)
    const thetaCenter = degToRad(wmStartDeg - i * wmStepDeg);
    const charArcRad = degToRad(4.2);

    for (const stroke of strokes) {
      const polys = addSerifCaps(stroke);
      for (const poly of polys) {
        const shape = new THREE.Shape();
        poly.forEach(([u, v], ptIdx) => {
          // Upright along bottom arc: +u decreases clockwise theta, +v decreases radius (moves up toward center)
          const th = thetaCenter - u * charArcRad;
          const r = wmR - v * wmHeight;
          const x = r * Math.sin(th);
          const y = r * Math.cos(th);
          if (ptIdx === 0) shape.moveTo(x, y);
          else shape.lineTo(x, y);
        });
        shape.closePath();
        parts.push(
          new THREE.ExtrudeGeometry(shape, {
            depth: 0.4,
            bevelEnabled: false,
          })
        );
      }
    }
  }

  const merged = mergeGeometries(parts, false);
  parts.forEach((p) => p.dispose());
  merged.translate(0, 0, zStartMm);
  merged.computeVertexNormals();
  return merged;
}

/**
 * Generate exact SVG markup for the dilated dial at true millimetre scale (250 x 250 mm viewBox).
 */
export function generateWarpedDialSvg(eccentricity: number): string {
  const ticks = computeDialTicks(eccentricity);
  const markers = computeDialMarkers(eccentricity);
  const d = CASE_SPECS.dialDiameterMm;
  const cx = d * 0.5;
  const cy = d * 0.5;

  const tickPaths = ticks
    .map((t) => {
      const th = t.dilatedAngleRad;
      const rOut = 117;
      const len = t.index === 0 || t.index === 30 ? 11.5 : t.isMajorHour ? 8.5 : 4.2;
      const rIn = rOut - len;
      const x1 = cx + rIn * Math.sin(th);
      const y1 = cy - rIn * Math.cos(th);
      const x2 = cx + rOut * Math.sin(th);
      const y2 = cy - rOut * Math.cos(th);
      const w = t.index === 0 || t.index === 30 ? 2.2 : t.isMajorHour ? 1.5 : 0.75;
      return `<line x1="${x1.toFixed(3)}" y1="${y1.toFixed(3)}" x2="${x2.toFixed(3)}" y2="${y2.toFixed(3)}" stroke="#E9E8E4" stroke-width="${w}" />`;
    })
    .join('\n  ');

  const numeralPaths = markers
    .map((m) => {
      const phiCenterRad = degToRad(m.normalAngleDeg);
      const isBottom = m.marker === 5 || m.marker === 6 || m.marker === 7;
      const isSix = m.marker === 6;
      const isTwelve = m.marker === 12;
      const nominalSpanRad = degToRad(isSix ? 24.5 : isTwelve ? 17.0 : m.label.length === 2 ? 17.5 : 13.0);
      const rMid = isSix ? 88.5 : 93.0;
      const radialHeight = isTwelve ? 24.0 : isSix ? 23.0 : 21.0;

      const chars = m.label.split('');
      return chars
        .map((ch, idx) => {
          const strokes = GLYPH_STROKES[ch] ?? [];
          const uScale = chars.length === 2 ? 0.44 : 0.86;
          const uOffset = chars.length === 2 ? (idx === 0 ? -0.25 : 0.25) : 0;
          return strokes
            .flatMap(addSerifCaps)
            .map((poly) => {
              const pts = poly
                .map(([u, v]) => {
                  const [x, y] = mapUVToDialXY(
                    u * uScale + uOffset,
                    v,
                    phiCenterRad,
                    nominalSpanRad,
                    rMid,
                    radialHeight,
                    eccentricity,
                    isBottom
                  );
                  return `${(cx + x).toFixed(3)},${(cy - y).toFixed(3)}`;
                })
                .join(' ');
              return `<polygon points="${pts}" fill="#DDE1E5" />`;
            })
            .join('\n  ');
        })
        .join('\n  ');
    })
    .join('\n  ');

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${d}mm" height="${d}mm" viewBox="0 0 ${d} ${d}">
  <title>TD-01 TIME DILATION Dial (e=${eccentricity.toFixed(2)}, Ø${d} mm)</title>
  <rect width="${d}" height="${d}" fill="#08090B" />
  <circle cx="${cx}" cy="${cy}" r="${CASE_SPECS.dialRadiusMm}" fill="#15181C" stroke="#24282E" stroke-width="0.6" />
  <circle cx="${cx}" cy="${cy}" r="118.0" fill="none" stroke="#646A72" stroke-width="0.5" />
  <circle cx="${cx}" cy="${cy}" r="7.0" fill="#08090B" stroke="#646A72" stroke-width="0.5" />
  ${tickPaths}
  ${numeralPaths}
</svg>`;
}
