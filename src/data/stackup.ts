/**
 * Canonical Z-height axial stack-up for TD-01.
 * Datum Z = 0 is the rear surface of the main bearing backplate.
 * Positive Z points toward the front dial and hands.
 */

export interface StackupLayer {
  id: string;
  name: string;
  startZMm: number;
  endZMm: number;
  thicknessMm: number;
  subsystem:
    | 'rear-housing'
    | 'motor-drive'
    | 'structure'
    | 'round-reduction'
    | 'elliptical-second'
    | 'elliptical-minute'
    | 'elliptical-hour'
    | 'dial'
    | 'hands'
    | 'front-case';
  explodeOrder: number;
  notes: string;
}

export const AXIAL_STACKUP: StackupLayer[] = [
  { id: 'rear-cover', name: 'Rear cover', startZMm: -33, endZMm: -30, thicknessMm: 3, subsystem: 'rear-housing', explodeOrder: 16, notes: 'Enclosure rear cover & wall mount interface' },
  { id: 'motor-belt', name: 'Motor and belt compartment', startZMm: -30, endZMm: 0, thicknessMm: 30, subsystem: 'motor-drive', explodeOrder: 14, notes: 'NEMA 17 pancake, 5mm bracket, GT2 pulleys, 6mm belt, ESP32/TMC2209' },
  { id: 'main-backplate', name: 'Main backplate', startZMm: 0, endZMm: 6, thicknessMm: 6, subsystem: 'structure', explodeOrder: 12, notes: '208 x 208 x 6 mm datum bearing plate with 4mm ribs' },
  { id: 'round-p1', name: 'Round reduction P1', startZMm: 7, endZMm: 11, thicknessMm: 4, subsystem: 'round-reduction', explodeOrder: 11, notes: 'R2 (A 20T -> B 60T) and R6 (E 20T -> H 80T)' },
  { id: 'bridge-b1', name: 'Bearing bridge B1', startZMm: 12, endZMm: 17, thicknessMm: 5, subsystem: 'structure', explodeOrder: 11, notes: 'Intermediate bearing support plane B1' },
  { id: 'round-p2', name: 'Round reduction P2', startZMm: 18, endZMm: 22, thicknessMm: 4, subsystem: 'round-reduction', explodeOrder: 11, notes: 'R1 (S 20T -> A 40T), R3 (B 20T -> D 40T), R5 (M 20T -> E 60T)' },
  { id: 'bridge-b2', name: 'Bearing bridge B2', startZMm: 23, endZMm: 28, thicknessMm: 5, subsystem: 'structure', explodeOrder: 11, notes: 'Intermediate bearing support plane B2' },
  { id: 'round-p3', name: 'Round reduction P3', startZMm: 29, endZMm: 33, thicknessMm: 4, subsystem: 'round-reduction', explodeOrder: 11, notes: 'R4 (D 20T -> M 100T)' },
  { id: 'bridge-b3', name: 'Bearing bridge B3', startZMm: 34, endZMm: 39, thicknessMm: 5, subsystem: 'structure', explodeOrder: 11, notes: 'Reduction-to-elliptical transition bridge' },
  { id: 'elliptical-second', name: 'Second elliptical pair', startZMm: 40, endZMm: 46, thicknessMm: 6, subsystem: 'elliptical-second', explodeOrder: 10, notes: 'S -> C, 40T m=1.5 e=0.40, driving 3mm solid steel rod' },
  { id: 'bridge-b4', name: 'Bearing bridge B4', startZMm: 47, endZMm: 52, thicknessMm: 5, subsystem: 'structure', explodeOrder: 9, notes: 'Inter-elliptical plane separator & PTFE thrust plane' },
  { id: 'elliptical-minute', name: 'Minute elliptical pair', startZMm: 53, endZMm: 59, thicknessMm: 6, subsystem: 'elliptical-minute', explodeOrder: 9, notes: 'M -> C, 40T m=1.5 e=0.40, driving 6mm OD hollow minute tube' },
  { id: 'bridge-b5', name: 'Bearing bridge B5', startZMm: 60, endZMm: 65, thicknessMm: 5, subsystem: 'structure', explodeOrder: 8, notes: 'Inter-elliptical plane separator & PTFE thrust plane' },
  { id: 'elliptical-hour', name: 'Hour elliptical pair', startZMm: 66, endZMm: 72, thicknessMm: 6, subsystem: 'elliptical-hour', explodeOrder: 8, notes: 'H -> C, 40T m=1.5 e=0.40, driving 10mm OD hollow hour tube' },
  { id: 'bridge-b6', name: 'Bearing bridge B6', startZMm: 73, endZMm: 78, thicknessMm: 5, subsystem: 'structure', explodeOrder: 7, notes: 'Upper elliptical retention bridge' },
  { id: 'front-support', name: 'Front bearing support', startZMm: 82, endZMm: 87, thicknessMm: 5, subsystem: 'structure', explodeOrder: 7, notes: 'Coaxial 6800ZZ external support spider behind dial' },
  { id: 'dial-plate', name: 'Dial plate', startZMm: 89, endZMm: 92, thicknessMm: 3, subsystem: 'dial', explodeOrder: 6, notes: '250 mm diameter, 3 mm thick warped-numeral dial' },
  { id: 'hour-hand', name: 'Hour hand', startZMm: 94, endZMm: 95.2, thicknessMm: 1.2, subsystem: 'hands', explodeOrder: 5, notes: '76 mm forward, 25 mm counterweight radius' },
  { id: 'minute-hand', name: 'Minute hand', startZMm: 97, endZMm: 98.2, thicknessMm: 1.2, subsystem: 'hands', explodeOrder: 4, notes: '108 mm forward, 30 mm counterweight radius' },
  { id: 'second-hand', name: 'Second hand', startZMm: 100, endZMm: 100.8, thicknessMm: 0.8, subsystem: 'hands', explodeOrder: 3, notes: '117 mm forward, 32 mm counterweight radius' },
  { id: 'transparent-cover', name: 'Transparent cover', startZMm: 105, endZMm: 107, thicknessMm: 2, subsystem: 'front-case', explodeOrder: 1, notes: 'Front crystal / clear acrylic cover inside bezel' },
];

export const STACKUP_TOTAL_DEPTH_MM = 107 - (-33); // 140 mm
