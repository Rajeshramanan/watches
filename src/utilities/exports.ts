import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { STLExporter } from 'three/examples/jsm/exporters/STLExporter.js';
import {
  CASE_SPECS,
  PROJECT_META,
} from '../data/clockSpecifications';
import { BILL_OF_MATERIALS } from '../data/billOfMaterials';
import { AXIAL_STACKUP } from '../data/stackup';
import { SHAFT_COORDINATES } from '../data/assemblyCoordinates';
import { computeDialMarkers, computeDialTicks } from '../simulation/clockMath';
import { computeEllipticalGearParams } from '../simulation/ellipseMath';
import { generateWarpedDialSvg } from '../geometry/dialGeometry';
import {
  createCalibrationCouponGeometry,
  createTestRigBaseplateGeometry,
} from '../geometry/testRigGeometry';

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportViewportPng(canvas: HTMLCanvasElement | null, filename = 'TD01-viewport.png') {
  if (!canvas) return false;
  try {
    const dataUrl = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    return true;
  } catch {
    return false;
  }
}

export function exportWarpedDialSvgFile(eccentricity: number) {
  const svg = generateWarpedDialSvg(eccentricity);
  triggerDownload(
    new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }),
    `TD01-warped-dial-e${eccentricity.toFixed(2)}-${CASE_SPECS.dialDiameterMm}mm.svg`
  );
}

export function exportDialMarkersCsv(eccentricity: number) {
  const markers = computeDialMarkers(eccentricity);
  const ticks = computeDialTicks(eccentricity);
  const lines = [
    'Type,IndexOrMarker,NormalAngleDeg,DilatedAngleDeg,InstantaneousSpeedRatio',
    ...markers.map(
      (m) =>
        `HourMarker,${m.marker},${m.normalAngleDeg.toFixed(6)},${m.dilatedAngleDeg.toFixed(6)},${m.speedRatioAtMarker.toFixed(6)}`
    ),
    ...ticks.map(
      (t) =>
        `Tick,${t.index},${t.normalAngleDeg.toFixed(6)},${t.dilatedAngleDeg.toFixed(6)},${t.speedRatio.toFixed(6)}`
    ),
  ];
  triggerDownload(
    new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' }),
    `TD01-dial-angles-e${eccentricity.toFixed(2)}.csv`
  );
}

export function exportGearParametersCsv(params: {
  eccentricity: number;
  toothCount: number;
  moduleMm: number;
  faceWidthMm: number;
  pressureAngleDeg: number;
  backlashMm: number;
  clearanceMm: number;
}) {
  const g = computeEllipticalGearParams(params);
  const rows: Array<[string, string | number, string]> = [
    ['Eccentricity', g.eccentricity, 'dimensionless'],
    ['ToothCount', g.toothCount, 'teeth'],
    ['Module', g.moduleMm, 'mm'],
    ['MajorSemiAxis_a', g.majorSemiAxisMm.toFixed(10), 'mm'],
    ['MinorSemiAxis_b', g.minorSemiAxisMm.toFixed(10), 'mm'],
    ['FocalOffset_c', g.focalOffsetMm.toFixed(10), 'mm'],
    ['CentreDistance_2a', g.centreDistanceMm.toFixed(10), 'mm'],
    ['MinFocalRadius', g.minFocalRadiusMm.toFixed(10), 'mm'],
    ['MaxFocalRadius', g.maxFocalRadiusMm.toFixed(10), 'mm'],
    ['CircularPitch', g.circularPitchMm.toFixed(10), 'mm'],
    ['PitchPerimeter', g.perimeterMm.toFixed(10), 'mm'],
    ['FaceWidth', g.faceWidthMm, 'mm'],
    ['PressureAngle', g.pressureAngleDeg, 'deg'],
    ['BacklashTarget', g.backlashMm, 'mm'],
    ['ClearanceTarget', g.clearanceMm, 'mm'],
    ['ValidationStatus', g.isBaselineValidated ? 'Baseline Pitch Verified' : 'Unvalidated Parametric', 'note'],
  ];
  const csv = ['Parameter,Value,Unit', ...rows.map((r) => r.join(','))].join('\n');
  triggerDownload(
    new Blob([csv], { type: 'text/csv;charset=utf-8' }),
    `TD01-elliptical-gear-params-e${g.eccentricity.toFixed(2)}.csv`
  );
}

export function exportBomCsv() {
  const header = 'ItemNo,PartNumber,Name,Category,Qty,Material,Specification,Sourcing,Status';
  const rows = BILL_OF_MATERIALS.map(
    (b) =>
      `${b.itemNo},"${b.partNumber}","${b.name}","${b.category}",${b.qty},"${b.material}","${b.specification.replace(/"/g, '""')}","${b.sourcing}","${b.status}"`
  );
  triggerDownload(
    new Blob([[header, ...rows].join('\n')], { type: 'text/csv;charset=utf-8' }),
    'TD01-bill-of-materials.csv'
  );
}

export function exportAssemblyJson(eccentricity: number) {
  const payload = {
    project: PROJECT_META,
    eccentricity,
    caseSpecsMm: CASE_SPECS,
    shaftCoordinatesMm: SHAFT_COORDINATES,
    axialStackupMm: AXIAL_STACKUP,
    ellipticalBaseline: computeEllipticalGearParams({
      eccentricity,
      toothCount: 40,
      moduleMm: 1.5,
    }),
    exportedAtIso: new Date().toISOString(),
    disclaimer: 'Preliminary digital engineering prototype; non-circular tooth flanks require physical manufacturing validation.',
  };
  triggerDownload(
    new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }),
    'TD01-assembly-configuration.json'
  );
}

export function exportSceneGlb(root: THREE.Object3D | null) {
  if (!root) return;
  const exporter = new GLTFExporter();
  exporter.parse(
    root,
    (result) => {
      if (result instanceof ArrayBuffer) {
        triggerDownload(
          new Blob([result], { type: 'model/gltf-binary' }),
          'TD01-assembly-visualization.glb'
        );
      } else {
        triggerDownload(
          new Blob([JSON.stringify(result, null, 2)], { type: 'model/gltf+json' }),
          'TD01-assembly-visualization.gltf'
        );
      }
    },
    (err) => {
      console.error('GLTF export failed:', err);
    },
    { binary: true }
  );
}

export function exportValidatedRigStl(kind: 'baseplate' | 'coupon') {
  const exporter = new STLExporter();
  const geom =
    kind === 'baseplate'
      ? createTestRigBaseplateGeometry()
      : createCalibrationCouponGeometry();
  const mesh = new THREE.Mesh(geom);
  const stlStr = exporter.parse(mesh, { binary: false });
  geom.dispose();
  triggerDownload(
    new Blob([stlStr], { type: 'model/stl' }),
    kind === 'baseplate' ? 'TD-RIG-01-baseplate-170x110x12mm.stl' : 'TD-RIG-01-bearing-calibration-coupon.stl'
  );
}
