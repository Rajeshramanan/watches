import * as THREE from 'three';
import {
  buildPitchEllipseArcTable,
  computeEllipticalGearParams,
  EllipticalGearGeometryParams,
  sampleEllipseAtArcLength,
} from '../simulation/ellipseMath';

export interface EllipticalGearMeshOptions {
  eccentricity: number;
  toothCount: number;
  moduleMm: number;
  faceWidthMm?: number;
  pressureAngleDeg?: number;
  backlashMm?: number;
  clearanceMm?: number;
  boreDiameterMm?: number;
  /** Phase offset in tooth pitches (0 for input gear, 0.5 for output gear). */
  phaseOffsetPitches?: number;
  includeLighteningPockets?: boolean;
  spokeStyle?: 'lightening' | 'horological';
}

export interface EllipticalGearContour {
  params: EllipticalGearGeometryParams;
  outerPoints: Array<{ x: number; y: number }>;
  pitchPoints: Array<{ x: number; y: number }>;
  toothStations: Array<{
    index: number;
    x: number;
    y: number;
    normalAngle: number;
    r: number;
  }>;
}

/**
 * Compute 2D tooth contour and pitch curve for a focus-pivoted elliptical gear.
 * Origin (0,0) is the active focus; geometric centre is at (-c, 0).
 * Teeth are distributed strictly at equal arc-length intervals along the pitch ellipse.
 *
 * NOTE: Tooth flanks use trapezoidal-involute approximation along the local pitch normal
 * (visualization-grade). Manufacturing-grade cutting requires rack-cutter envelope generation.
 */
export function buildEllipticalGearContour(
  options: EllipticalGearMeshOptions
): EllipticalGearContour {
  const params = computeEllipticalGearParams(options);
  const {
    majorSemiAxisMm: a,
    eccentricity: e,
    toothCount: N,
    addendumMm,
    dedendumMm,
    pressureAngleDeg,
    backlashMm,
  } = params;

  const { table, totalLength } = buildPitchEllipseArcTable(a, e, 1440);
  const circularPitch = totalLength / N;
  const phaseShiftS = (options.phaseOffsetPitches ?? 0) * circularPitch;

  const alphaRad = (pressureAngleDeg * Math.PI) / 180;
  const tanAlpha = Math.tan(alphaRad);

  // Tooth thickness on pitch curve = p/2 - backlash/2
  const halfPitchTooth = circularPitch * 0.25 - backlashMm * 0.25;
  const halfTip = Math.max(0.18 * circularPitch, halfPitchTooth - addendumMm * tanAlpha);
  const halfRoot = Math.min(0.42 * circularPitch, halfPitchTooth + dedendumMm * tanAlpha * 0.85);

  const outerPoints: Array<{ x: number; y: number }> = [];
  const toothStations: EllipticalGearContour['toothStations'] = [];

  for (let i = 0; i < N; i++) {
    const sCenter = i * circularPitch + phaseShiftS;
    const centerSample = sampleEllipseAtArcLength(table, totalLength, sCenter);
    toothStations.push({
      index: i,
      x: centerSample.x,
      y: centerSample.y,
      normalAngle: centerSample.normalAngle,
      r: centerSample.r,
    });

    // Build one tooth cycle across 7 stations in arc-length space:
    // root-left-end -> root-left-start -> pitch-left -> tip-left -> tip-right -> pitch-right -> root-right-start
    const sPrevValley = sCenter - circularPitch * 0.5;
    const sRootLeft = sCenter - halfRoot;
    const sPitchLeft = sCenter - halfPitchTooth * 0.96;
    const sTipLeft = sCenter - halfTip;
    const sTipRight = sCenter + halfTip;
    const sPitchRight = sCenter + halfPitchTooth * 0.96;
    const sRootRight = sCenter + halfRoot;

    const pValley = sampleEllipseAtArcLength(table, totalLength, sPrevValley);
    const pRL = sampleEllipseAtArcLength(table, totalLength, sRootLeft);
    const pPL = sampleEllipseAtArcLength(table, totalLength, sPitchLeft);
    const pTL = sampleEllipseAtArcLength(table, totalLength, sTipLeft);
    const pTR = sampleEllipseAtArcLength(table, totalLength, sTipRight);
    const pPR = sampleEllipseAtArcLength(table, totalLength, sPitchRight);
    const pRR = sampleEllipseAtArcLength(table, totalLength, sRootRight);

    const offsetPoint = (
      sample: ReturnType<typeof sampleEllipseAtArcLength>,
      radialOffset: number
    ) => ({
      x: sample.x + Math.cos(sample.normalAngle) * radialOffset,
      y: sample.y + Math.sin(sample.normalAngle) * radialOffset,
    });

    outerPoints.push(offsetPoint(pValley, -dedendumMm));
    outerPoints.push(offsetPoint(pRL, -dedendumMm));
    outerPoints.push(offsetPoint(pPL, 0));
    outerPoints.push(offsetPoint(pTL, addendumMm));
    outerPoints.push(offsetPoint(pTR, addendumMm));
    outerPoints.push(offsetPoint(pPR, 0));
    outerPoints.push(offsetPoint(pRR, -dedendumMm));
  }

  const pitchPoints = table.map((p) => ({ x: p.x, y: p.y }));

  return {
    params,
    outerPoints,
    pitchPoints,
    toothStations,
  };
}

/**
 * Create extruded 3D BufferGeometry for a focus-pivoted elliptical gear.
 * Rear face lies at Z = 0, front face at Z = faceWidthMm.
 */
export function createEllipticalGearGeometry(
  options: EllipticalGearMeshOptions
): THREE.BufferGeometry {
  const contour = buildEllipticalGearContour(options);
  const { params, outerPoints } = contour;
  const faceWidth = params.faceWidthMm;
  const boreRadius = (options.boreDiameterMm ?? 5) * 0.5;

  const shape = new THREE.Shape();
  outerPoints.forEach((pt, idx) => {
    if (idx === 0) shape.moveTo(pt.x, pt.y);
    else shape.lineTo(pt.x, pt.y);
  });
  shape.closePath();

  // Central shaft bore at focus (0, 0)
  const boreHole = new THREE.Path();
  boreHole.absarc(0, 0, boreRadius, 0, Math.PI * 2, true);
  shape.holes.push(boreHole);

  // Open-worked horological spoke apertures or mass-relief spoke pockets
  if (options.includeLighteningPockets !== false && params.majorSemiAxisMm > 20) {
    const c = params.focalOffsetMm;
    const rMin = params.minFocalRadiusMm;

    if (options.spokeStyle === 'horological') {
      // Sculpted open-worked kidney/sector apertures maintaining >= 5.5 mm rim below roots & solid hub collar
      const hubCollarR = Math.max(boreRadius + 3.2, 6.2);
      const minRimSafety = params.dedendumMm + 4.8;

      // Primary sculpted aperture on the long (-X) side (also acts as mass-relief counterbalance!)
      const longCenterX = -c * 1.48;
      const longR = Math.max(4.0, Math.min(9.2, rMin * 0.48));
      if (Math.abs(longCenterX) + longR < params.maxFocalRadiusMm - minRimSafety) {
        const pLong = new THREE.Path();
        pLong.absellipse(longCenterX, 0, longR * 1.15, longR * 0.85, 0, Math.PI * 2, true, 0);
        shape.holes.push(pLong);
      }

      // Two symmetrical curved apertures above and below geometric centre
      const sideX = -c * 0.78;
      const sideY = params.minorSemiAxisMm * 0.44;
      const sideRx = Math.max(3.4, Math.min(7.4, rMin * 0.36));
      const sideRy = Math.max(3.0, Math.min(6.0, rMin * 0.29));
      if (
        sideY + sideRy < params.minorSemiAxisMm - minRimSafety &&
        Math.hypot(sideX, sideY) - sideRx > hubCollarR
      ) {
        const pTop = new THREE.Path();
        pTop.absellipse(sideX, sideY, sideRx, sideRy, 0, Math.PI * 2, true, -0.25);
        shape.holes.push(pTop);

        const pBot = new THREE.Path();
        pBot.absellipse(sideX, -sideY, sideRx, sideRy, 0, Math.PI * 2, true, 0.25);
        shape.holes.push(pBot);
      }

      // Secondary precision balance aperture on the short-to-mid flanks
      const flankX = c * 0.12;
      const flankY = params.minorSemiAxisMm * 0.46;
      const flankR = 3.6;
      if (
        flankY + flankR < params.minorSemiAxisMm - minRimSafety &&
        Math.hypot(flankX, flankY) - flankR > hubCollarR
      ) {
        const pFT = new THREE.Path();
        pFT.absarc(flankX, flankY, flankR, 0, Math.PI * 2, true);
        shape.holes.push(pFT);

        const pFB = new THREE.Path();
        pFB.absarc(flankX, -flankY, flankR, 0, Math.PI * 2, true);
        shape.holes.push(pFB);
      }
    } else {
      // Standard mass-relief pockets (Option A)
      const bigPocketR = Math.max(3.5, Math.min(8.5, rMin * 0.42));
      const pocketX = -c * 1.42;
      if (Math.abs(pocketX) + bigPocketR < params.maxFocalRadiusMm - params.dedendumMm - 4) {
        const p1 = new THREE.Path();
        p1.absarc(pocketX, 0, bigPocketR, 0, Math.PI * 2, true);
        shape.holes.push(p1);
      }

      const sidePocketR = Math.max(2.8, Math.min(6.2, rMin * 0.31));
      const sideX = -c * 0.92;
      const sideY = params.minorSemiAxisMm * 0.45;
      if (sideY + sidePocketR < params.minorSemiAxisMm - params.dedendumMm - 4) {
        const pTop = new THREE.Path();
        pTop.absarc(sideX, sideY, sidePocketR, 0, Math.PI * 2, true);
        shape.holes.push(pTop);

        const pBot = new THREE.Path();
        pBot.absarc(sideX, -sideY, sidePocketR, 0, Math.PI * 2, true);
        shape.holes.push(pBot);
      }
    }
  }

  const extrudeSettings: THREE.ExtrudeGeometryOptions = {
    depth: Math.max(0.5, faceWidth - 0.3),
    bevelEnabled: true,
    bevelThickness: 0.15,
    bevelSize: 0.12,
    bevelSegments: 1,
    curveSegments: 24,
  };

  const geom = new THREE.ExtrudeGeometry(shape, extrudeSettings);
  // Shift slightly so rear face sits cleanly at z = 0
  geom.translate(0, 0, 0.15);
  geom.computeVertexNormals();
  return geom;
}
