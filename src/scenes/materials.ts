import * as THREE from 'three';
import {
  FinishVariant,
  GearMaterialVariant,
  RenderViewMode,
} from '../data/clockSpecifications';

let cachedBrushedTex: THREE.CanvasTexture | null = null;
let cachedPeiTex: THREE.CanvasTexture | null = null;

/**
 * Procedural directional brushed metal roughness/bump texture.
 */
export function getBrushedMetalTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  if (cachedBrushedTex) return cachedBrushedTex;

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y++) {
    const v = 105 + Math.floor(Math.sin(y * 1.7) * 18 + ((y * 37) % 35));
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(0, y, 256, 1);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  cachedBrushedTex = tex;
  return tex;
}

/**
 * Procedural fine PEI powder-coated matte dial micro-texture.
 */
export function getPeiGrainTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  if (cachedPeiTex) return cachedPeiTex;

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const img = ctx.createImageData(256, 256);
  // Deterministic LCG micro-noise (no flickering/random jitter)
  let seed = 42197;
  for (let i = 0; i < img.data.length; i += 4) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const n = 112 + (seed % 34);
    img.data[i] = n;
    img.data[i + 1] = n;
    img.data[i + 2] = n;
    img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(5, 5);
  cachedPeiTex = tex;
  return tex;
}

export interface MaterialPaletteConfig {
  finish: FinishVariant;
  gearMaterial: GearMaterialVariant;
  viewMode: RenderViewMode;
  xrayOpacity: number;
  clippingPlanes: THREE.Plane[];
}

export function getFinishColors(finish: FinishVariant) {
  if (finish === 'gold') {
    return {
      caseColor: '#B28A45',
      bezelColor: '#C59E56',
      dialColor: '#E7DFCD',
      numeralColor: '#211E19',
      handColor: '#D6BC83',
      secondHandColor: '#A63F27',
      counterweightColor: '#9D7738',
      accentColor: '#A63F27',
    };
  }
  return {
    caseColor: '#363C47',
    bezelColor: '#48505E',
    dialColor: '#15181C',
    numeralColor: '#DDE1E5',
    handColor: '#D4D9DF',
    secondHandColor: '#FF7020',
    counterweightColor: '#B89352',
    accentColor: '#FF7020',
  };
}

export function getGearMaterialProps(
  variant: GearMaterialVariant,
  isElliptical: boolean
): {
  color: string;
  roughness: number;
  metalness: number;
  transparent: boolean;
  opacity: number;
  wireframe: boolean;
} {
  switch (variant) {
    case 'ivory':
      return {
        color: isElliptical ? '#E3DEC9' : '#D5D0BE',
        roughness: 0.42,
        metalness: 0.04,
        transparent: false,
        opacity: 1,
        wireframe: false,
      };
    case 'bronze':
      return {
        color: isElliptical ? '#B0854B' : '#96703D',
        roughness: 0.30,
        metalness: 0.80,
        transparent: false,
        opacity: 1,
        wireframe: false,
      };
    case 'translucent':
      return {
        color: isElliptical ? '#7198AE' : '#8DAEC1',
        roughness: 0.16,
        metalness: 0.1,
        transparent: true,
        opacity: 0.48,
        wireframe: false,
      };
    case 'blueprint':
      return {
        color: '#7198AE',
        roughness: 0.5,
        metalness: 0.1,
        transparent: true,
        opacity: 0.85,
        wireframe: true,
      };
    case 'graphite':
    default:
      return {
        color: isElliptical ? '#383E48' : '#4C535F',
        roughness: 0.48,
        metalness: 0.18,
        transparent: false,
        opacity: 1,
        wireframe: false,
      };
  }
}

export function getEllipticalFinishProps(
  finish: 'brass' | 'champagne' | 'silver' | 'graphite' | 'gunmetal' | 'polymer'
): { color: string; roughness: number; metalness: number } {
  switch (finish) {
    case 'brass':
      return { color: '#C29952', roughness: 0.28, metalness: 0.84 };
    case 'champagne':
      return { color: '#D6BC83', roughness: 0.24, metalness: 0.86 };
    case 'silver':
      return { color: '#DCE1E7', roughness: 0.20, metalness: 0.90 };
    case 'gunmetal':
      return { color: '#454C58', roughness: 0.32, metalness: 0.78 };
    case 'polymer':
      return { color: '#D9D3C3', roughness: 0.52, metalness: 0.04 };
    case 'graphite':
    default:
      return { color: '#383E48', roughness: 0.46, metalness: 0.18 };
  }
}

export function getBridgeFinishProps(
  finish: 'silver' | 'champagne' | 'gunmetal'
): { color: string; roughness: number; metalness: number } {
  switch (finish) {
    case 'champagne':
      return { color: '#D6BC83', roughness: 0.22, metalness: 0.88 };
    case 'gunmetal':
      return { color: '#474F5B', roughness: 0.28, metalness: 0.82 };
    case 'silver':
    default:
      return { color: '#E2E7ED', roughness: 0.18, metalness: 0.92 };
  }
}

export function isShellComponent(id: string): boolean {
  return (
    id === 'front-cover' ||
    id === 'front-bezel' ||
    id === 'outer-case' ||
    id === 'case-lugs' ||
    id === 'dial-plate' ||
    id === 'aperture-trim' ||
    id === 'chamber-plate' ||
    id === 'rear-cover'
  );
}

export function isPowerFlowComponentActive(
  id: string,
  path: 'all' | 'second' | 'minute' | 'hour'
): boolean {
  if (path === 'all') {
    return (
      id.startsWith('elliptical-') ||
      id.startsWith('gear-r') ||
      id.startsWith('hyb-') ||
      id.startsWith('elec-') ||
      id.startsWith('pulley-') ||
      id === 'timing-belt' ||
      id === 'stepper-motor' ||
      id.endsWith('-hand') ||
      id === 'second-rod' ||
      id === 'minute-tube' ||
      id === 'hour-tube'
    );
  }
  const commonDrive = ['stepper-motor', 'pulley-driver', 'pulley-driven', 'timing-belt'];
  if (commonDrive.includes(id)) return true;

  if (path === 'second') {
    return (
      id === 'elliptical-second-in' ||
      id === 'elliptical-second-out' ||
      id === 'hyb-sec-motor' ||
      id.startsWith('elec-sec-') ||
      id === 'second-rod' ||
      id === 'second-hand'
    );
  }

  const minuteTrain = [
    'gear-r1-driver',
    'gear-r1-driven',
    'gear-r2-driver',
    'gear-r2-driven',
    'gear-r3-driver',
    'gear-r3-driven',
    'gear-r4-driver',
    'gear-r4-driven',
  ];

  if (path === 'minute') {
    return (
      minuteTrain.includes(id) ||
      id === 'elliptical-minute-in' ||
      id === 'elliptical-minute-out' ||
      id.startsWith('hyb-min-') ||
      id.startsWith('elec-min-') ||
      id === 'minute-tube' ||
      id === 'minute-hand'
    );
  }

  // hour path
  return (
    minuteTrain.includes(id) ||
    id === 'gear-r5-driver' ||
    id === 'gear-r5-driven' ||
    id === 'gear-r6-driver' ||
    id === 'gear-r6-driven' ||
    id === 'elliptical-hour-in' ||
    id === 'elliptical-hour-out' ||
    id.startsWith('hyb-hr-') ||
    id.startsWith('elec-hr-') ||
    id === 'hour-tube' ||
    id === 'hour-hand'
  );
}

/**
 * Helper to adjust color/opacity/wireframe based on view mode, selection, and power-flow.
 */
export function resolveRenderOverrides(opts: {
  componentId: string;
  viewMode: RenderViewMode;
  xrayOpacity: number;
  powerFlowPath: 'all' | 'second' | 'minute' | 'hour';
  selectedId: string | null;
  hoveredId: string | null;
  isolatedId: string | null;
  sixtySecondMode: boolean;
}) {
  const {
    componentId,
    viewMode,
    xrayOpacity,
    powerFlowPath,
    selectedId,
    hoveredId,
    isolatedId,
    sixtySecondMode,
  } = opts;

  const isSelected = selectedId === componentId;
  const isHovered = hoveredId === componentId;

  if (isolatedId && isolatedId !== componentId) {
    return { visible: false, opacity: 0, transparent: true, wireframe: false, emissive: '#000000', emissiveIntensity: 0 };
  }

  if (viewMode === 'isolated' && selectedId && selectedId !== componentId) {
    return { visible: false, opacity: 0, transparent: true, wireframe: false, emissive: '#000000', emissiveIntensity: 0 };
  }

  let opacity = 1;
  let transparent = false;
  let wireframe = viewMode === 'wireframe' || viewMode === 'blueprint';
  let emissive = isSelected ? '#FF7020' : isHovered ? '#7198AE' : '#000000';
  let emissiveIntensity = isSelected ? 0.35 : isHovered ? 0.2 : 0;

  if (viewMode === 'xray' && isShellComponent(componentId)) {
    opacity = xrayOpacity;
    transparent = true;
  }

  if (viewMode === 'powerflow') {
    const active = isPowerFlowComponentActive(componentId, powerFlowPath);
    if (!active) {
      opacity = 0.14;
      transparent = true;
    } else {
      emissive = '#FF7020';
      emissiveIntensity = 0.28;
    }
  }

  if (sixtySecondMode) {
    const isSecondsFocus =
      componentId === 'second-hand' ||
      componentId === 'second-counterweight' ||
      componentId === 'elliptical-second-in' ||
      componentId === 'elliptical-second-out' ||
      componentId === 'dial-plate' ||
      componentId === 'dial-track' ||
      componentId === 'dial-numerals' ||
      componentId === 'front-bezel';
    if (!isSecondsFocus && !isSelected) {
      opacity = Math.min(opacity, 0.28);
      transparent = true;
    }
  }

  return { visible: true, opacity, transparent, wireframe, emissive, emissiveIntensity };
}
