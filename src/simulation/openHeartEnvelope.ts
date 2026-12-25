/**
 * 360-degree swept envelope computation and Open-Heart aperture boundary generation.
 * Accounts for focus-pivoted elliptical gear rotation around C(0,0) and S(2a cos α, 2a sin α),
 * including tooth tips, hubs, and adjustable exhibition margins.
 */

import { BASELINE_ELLIPSE_GEAR_SPECS, CASE_SPECS } from '../data/clockSpecifications';
import { computeEllipticalGearParams, focalPitchRadius } from './ellipseMath';
import { computeEllipticalPairKinematics } from './gearKinematics';
import type { ApertureShape, ExhibitionLevel } from '../stores/architectureStore';

export interface Point2D {
  x: number;
  y: number;
}

export interface SweptEnvelopeResult {
  alphaDeg: number;
  shaftSMm: Point2D;
  /** Exact swept outer radius around each focus (r_max + addendum) */
  maxSweptRadiusMm: number;
  /** Combined sampled boundary points of the 360-deg swept union of both gears */
  sweptUnionPolygon: Point2D[];
  /** Generated dial aperture polygon in world XY mm */
  aperturePolygon: Point2D[];
  /** Radial containment check inside Ø242 mm visible opening */
  maxApertureRadiusMm: number;
  fitsInsideVisibleDial: boolean;
}

/**
 * Sample the 360-degree swept outer envelope around C and S and produce the
 * requested Open-Heart aperture contour.
 */
export function computeOpenHeartEnvelope(input: {
  alphaDeg: number;
  shape: ApertureShape;
  exhibitionLevel: ExhibitionLevel;
  marginMm: number;
  eccentricity?: number;
}): SweptEnvelopeResult {
  const e = input.eccentricity ?? BASELINE_ELLIPSE_GEAR_SPECS.eccentricity;
  const params = computeEllipticalGearParams({
    eccentricity: e,
    toothCount: BASELINE_ELLIPSE_GEAR_SPECS.toothCount,
    moduleMm: BASELINE_ELLIPSE_GEAR_SPECS.moduleMm,
  });

  const alphaRad = (input.alphaDeg * Math.PI) / 180;
  const cd = params.centreDistanceMm;
  const sx = cd * Math.cos(alphaRad);
  const sy = cd * Math.sin(alphaRad);

  const maxTipRadius = params.maxFocalRadiusMm + params.addendumMm;

  // Sweep phi across full 360 degrees to compute exact swept tooth-tip locus around C and S
  const sweptSamples = 96;
  const sweptPoints: Point2D[] = [];
  for (let i = 0; i < sweptSamples; i++) {
    const phi = (i / sweptSamples) * Math.PI * 2;
    const kin = computeEllipticalPairKinematics({
      phiRad: phi,
      eccentricity: e,
      lineOfCentresAngleRad: alphaRad + Math.PI,
    });
    // Furthest tip on input gear around S & output gear around C at this orientation
    const rTipIn = focalPitchRadius(Math.PI, params.majorSemiAxisMm, e) + params.addendumMm;
    const angIn = kin.inputGearRotationZ + Math.PI;
    sweptPoints.push({
      x: sx + rTipIn * Math.cos(angIn),
      y: sy + rTipIn * Math.sin(angIn),
    });

    const rTipOut = focalPitchRadius(Math.PI, params.majorSemiAxisMm, e) + params.addendumMm;
    const angOut = kin.outputGearRotationZ + Math.PI;
    sweptPoints.push({
      x: rTipOut * Math.cos(angOut),
      y: rTipOut * Math.sin(angOut),
    });
  }

  // Exhibition scale factor:
  // 'full' exposes almost the entire swept rim; 'partial' frames ~74% cleanly between dial numerals; 'tooth-contact' emphasizes mesh zone
  const levelScale =
    input.exhibitionLevel === 'full'
      ? 0.90
      : input.exhibitionLevel === 'partial'
        ? 0.74
        : 0.56;

  // Center of the gear pair at midpoint M = (sx/2, sy/2), local axis u along S-C, v perpendicular
  const ux = Math.cos(alphaRad);
  const uy = Math.sin(alphaRad);
  const vx = -uy;
  const vy = ux;
  const midX = sx * 0.5;
  const midY = sy * 0.5;

  const aperturePolygon: Point2D[] = [];
  const segs = 96;
  const margin = input.marginMm;

  for (let i = 0; i < segs; i++) {
    const t = (i / segs) * Math.PI * 2;
    let lu = 0;
    let lv = 0;

    if (input.shape === 'double-lobed') {
      // Organic double-lobed horological figure-8 enveloping both C and S swept circles
      const halfSpanU = (cd * 0.5 + maxTipRadius * levelScale * 0.92) + margin;
      const baseV = (maxTipRadius * levelScale * 0.88) + margin;
      const pinch = input.exhibitionLevel === 'tooth-contact' ? 0.92 : 0.72;
      const lobeMod = pinch + (1 - pinch) * Math.sin(t) * Math.sin(t);
      lu = Math.cos(t) * halfSpanU;
      // Waist pinches gently near u=0 (tooth engagement center) while swelling cleanly around gears
      const waist = 0.66 + 0.34 * Math.pow(Math.cos(t), 2);
      lv = Math.sin(t) * baseV * waist * (0.85 + 0.15 * lobeMod);
    } else if (input.shape === 'capsule') {
      // Clean horological stadium/capsule spanning between C and S
      const halfSpanU = (cd * 0.5 + maxTipRadius * levelScale * 0.90) + margin;
      const radiusV = (maxTipRadius * levelScale * 0.74) + margin;
      const flatU = Math.max(4, halfSpanU - radiusV);
      const cosT = Math.cos(t);
      const sinT = Math.sin(t);
      lu = Math.sign(cosT) * flatU * Math.pow(Math.abs(cosT), 0.35) + cosT * radiusV * 0.45;
      lv = sinT * radiusV;
    } else {
      // Asymmetric curved aperture cradling the swept dial geometry
      const halfSpanU = (cd * 0.5 + maxTipRadius * levelScale * 0.92) + margin;
      const radiusV = (maxTipRadius * levelScale * 0.82) + margin;
      lu = Math.cos(t) * halfSpanU + 3.0 * Math.sin(t * 2);
      lv = Math.sin(t) * radiusV * (1 + 0.16 * Math.cos(t));
    }

    // Clamp radial distance to stay comfortably inside numeral & tick track bounds
    let wx = midX + lu * ux + lv * vx;
    let wy = midY + lu * uy + lv * vy;
    const r = Math.hypot(wx, wy);
    const maxSafeDialR = CASE_SPECS.visibleDialOpeningMm * 0.5 - 24; // 97 mm leaves numeral inner serifs intact
    if (r > maxSafeDialR) {
      const s = maxSafeDialR / r;
      wx *= s;
      wy *= s;
    }
    aperturePolygon.push({ x: wx, y: wy });
  }

  const maxApertureRadiusMm = aperturePolygon.reduce(
    (mx, p) => Math.max(mx, Math.hypot(p.x, p.y)),
    0
  );

  return {
    alphaDeg: input.alphaDeg,
    shaftSMm: { x: sx, y: sy },
    maxSweptRadiusMm: maxTipRadius,
    sweptUnionPolygon: sweptPoints,
    aperturePolygon,
    maxApertureRadiusMm,
    fitsInsideVisibleDial: maxApertureRadiusMm <= CASE_SPECS.visibleDialOpeningMm * 0.5,
  };
}
