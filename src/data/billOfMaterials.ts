/**
 * Structured Bill of Materials derived from the TD-01 component registry and bearing catalog.
 */

export interface BomItem {
  itemNo: number;
  partNumber: string;
  name: string;
  category: string;
  qty: number;
  material: string;
  specification: string;
  sourcing: 'COTS' | '3D Print (FDM)' | 'Machined / Cut' | 'Fastener';
  status: string;
}

export const BILL_OF_MATERIALS: BomItem[] = [
  { itemNo: 1, partNumber: 'TD01-MOT-001', name: 'NEMA 17 Pancake Stepper', qty: 1, category: 'Drive', material: 'Steel / Al', specification: '42×42×23 mm, 200 steps/rev, 1.8°', sourcing: 'COTS', status: 'Torque test required' },
  { itemNo: 2, partNumber: 'TD01-ELC-TMC', name: 'TMC2209 Stepper Driver', qty: 1, category: 'Electronics', material: 'PCB / IC', specification: '1/64 microstep mode, StealthChop2', sourcing: 'COTS', status: 'Specified' },
  { itemNo: 3, partNumber: 'TD01-ELC-MCU', name: 'ESP32 Microcontroller Module', qty: 1, category: 'Electronics', material: 'PCB / IC', specification: 'Dual-core MCU + hardware timer', sourcing: 'COTS', status: 'Specified' },
  { itemNo: 4, partNumber: 'TD01-ELC-RTC', name: 'DS3231 Precision RTC Module', qty: 1, category: 'Electronics', material: 'PCB / CR2032', specification: '±2 ppm TCXO + battery backup', sourcing: 'COTS', status: 'Specified' },
  { itemNo: 5, partNumber: 'TD01-ELC-BUCK', name: '5 V Buck Converter', qty: 1, category: 'Electronics', material: 'PCB', specification: '12 V in -> 5 V 2 A regulated out', sourcing: 'COTS', status: 'Specified' },
  { itemNo: 6, partNumber: 'TD01-ELC-PSU', name: '12 V DC Power Supply', qty: 1, category: 'Electronics', material: 'External PSU', specification: '12 V DC, 2 A minimum', sourcing: 'COTS', status: 'Specified' },
  { itemNo: 7, partNumber: 'TD01-ELC-HALL', name: 'Hall Effect Index Sensor + Magnet', qty: 3, category: 'Electronics', material: 'IC + NdFeB', specification: 'A3144/DRV5053 + Ø3×1.5 mm magnet', sourcing: 'COTS', status: 'Preliminary' },
  { itemNo: 8, partNumber: 'TD01-MOT-PUL', name: 'GT2 20T Timing Pulley', qty: 2, category: 'Drive', material: 'Anodized Al', specification: '20T, 6 mm belt, Ø5 mm bore', sourcing: 'COTS', status: 'Verified' },
  { itemNo: 9, partNumber: 'TD01-MOT-BLT', name: 'GT2 Closed-Loop Timing Belt', qty: 1, category: 'Drive', material: 'Neoprene/Glass', specification: '140 mm pitch length, 6 mm width', sourcing: 'COTS', status: 'Verified' },
  { itemNo: 10, partNumber: 'TD01-BRG-623', name: 'Ball Bearing 623ZZ', qty: 2, category: 'Bearings', material: 'Chrome Steel', specification: '3×10×4 mm (external Ø3 mm rod)', sourcing: 'COTS', status: 'Catalog spec' },
  { itemNo: 11, partNumber: 'TD01-BRG-686', name: 'Ball Bearing 686ZZ', qty: 2, category: 'Bearings', material: 'Chrome Steel', specification: '6×13×5 mm (external Ø6 mm tube)', sourcing: 'COTS', status: 'Catalog spec' },
  { itemNo: 12, partNumber: 'TD01-BRG-6800', name: 'Ball Bearing 6800ZZ', qty: 2, category: 'Bearings', material: 'Chrome Steel', specification: '10×19×5 mm (external Ø10 mm tube)', sourcing: 'COTS', status: 'Catalog spec' },
  { itemNo: 13, partNumber: 'TD01-BRG-625', name: 'Ball Bearing 625ZZ', qty: 14, category: 'Bearings', material: 'Chrome Steel', specification: '5×16×5 mm (Shafts S,M,H,A,B,D,E)', sourcing: 'COTS', status: 'Catalog spec' },
  { itemNo: 14, partNumber: 'TD01-BSH-34', name: 'Nested Sleeve Bushing 3×4×4', qty: 2, category: 'Bearings', material: 'PTFE / Bronze', specification: '3 mm ID × 4 mm OD × 4 mm length', sourcing: 'COTS', status: 'Preliminary' },
  { itemNo: 15, partNumber: 'TD01-BSH-68', name: 'Nested Sleeve Bushing 6×8×5', qty: 2, category: 'Bearings', material: 'PTFE / Bronze', specification: '6 mm ID × 8 mm OD × 5 mm length', sourcing: 'COTS', status: 'Preliminary' },
  { itemNo: 16, partNumber: 'TD01-COAX-ROD', name: 'Seconds Rod (Solid)', qty: 1, category: 'Coaxial', material: '304 Stainless', specification: 'Ø3 mm × 68 mm nominal', sourcing: 'Machined / Cut', status: 'Length review req.' },
  { itemNo: 17, partNumber: 'TD01-COAX-MIN', name: 'Minute Tube (Hollow)', qty: 1, category: 'Coaxial', material: 'Brass / Al', specification: 'Ø6 OD / Ø4 ID × 52 mm nominal', sourcing: 'Machined / Cut', status: 'Length review req.' },
  { itemNo: 18, partNumber: 'TD01-COAX-HR', name: 'Hour Tube (Hollow)', qty: 1, category: 'Coaxial', material: 'Brass / Al', specification: 'Ø10 OD / Ø8 ID × 36 mm nominal', sourcing: 'Machined / Cut', status: 'Length review req.' },
  { itemNo: 19, partNumber: 'TD01-ELL-40T', name: 'Focus-Pivoted Elliptical Gear (40T)', qty: 6, category: 'Gears', material: 'PLA+ / PETG', specification: 'e=0.40, m=1.5, 2a=62.58 mm, F=6 mm', sourcing: '3D Print (FDM)', status: 'Visualization-grade teeth' },
  { itemNo: 20, partNumber: 'TD01-RND-20T', name: 'Round Spur Pinion (20T)', qty: 6, category: 'Gears', material: 'PLA+ / POM', specification: 'm=1.0, Ø20 mm pitch, F=4 mm', sourcing: '3D Print (FDM)', status: 'Preliminary' },
  { itemNo: 21, partNumber: 'TD01-RND-40T', name: 'Round Spur Gear (40T)', qty: 2, category: 'Gears', material: 'PLA+ / POM', specification: 'm=1.0, Ø40 mm pitch, F=4 mm', sourcing: '3D Print (FDM)', status: 'Preliminary' },
  { itemNo: 22, partNumber: 'TD01-RND-60T', name: 'Round Spur Gear (60T)', qty: 2, category: 'Gears', material: 'PLA+ / POM', specification: 'm=1.0, Ø60 mm pitch, F=4 mm', sourcing: '3D Print (FDM)', status: 'Preliminary' },
  { itemNo: 23, partNumber: 'TD01-RND-80T', name: 'Round Spur Gear (80T)', qty: 1, category: 'Gears', material: 'PLA+ / POM', specification: 'm=1.0, Ø80 mm pitch, F=4 mm', sourcing: '3D Print (FDM)', status: 'Preliminary' },
  { itemNo: 24, partNumber: 'TD01-RND-100T', name: 'Round Spur Bull Gear (100T)', qty: 1, category: 'Gears', material: 'PLA+ / POM', specification: 'm=1.0, Ø100 mm pitch, F=4 mm', sourcing: '3D Print (FDM)', status: 'Preliminary' },
  { itemNo: 25, partNumber: 'TD01-STR-BP', name: 'Main Bearing Backplate', qty: 1, category: 'Structure', material: 'PETG', specification: '208×208×6 mm, 34×34 mm chamfers', sourcing: '3D Print (FDM)', status: 'Preliminary' },
  { itemNo: 26, partNumber: 'TD01-STR-BRG', name: 'Bearing Bridges B1–B6 + Front', qty: 7, category: 'Structure', material: 'PETG', specification: '5 mm structural bearing spiders', sourcing: '3D Print (FDM)', status: 'Collision check req.' },
  { itemNo: 27, partNumber: 'TD01-DIAL-SEC', name: 'Warped Dial Plate (4 Sectors)', qty: 4, category: 'Exterior', material: 'Textured PEI / PLA', specification: 'Ø250×3 mm segmented dial', sourcing: '3D Print (FDM)', status: 'Preliminary' },
  { itemNo: 28, partNumber: 'TD01-CASE-SEG', name: 'Outer Case & Bezel Segments', qty: 8, category: 'Exterior', material: 'PETG Matte', specification: 'Ø268 OD × 140 mm total depth', sourcing: '3D Print (FDM)', status: 'Preliminary' },
  { itemNo: 29, partNumber: 'TD01-HND-SET', name: 'Counterbalanced Hands & Weights', qty: 3, category: 'Hands', material: 'Al / PLA+ / Brass', specification: '76 / 108 / 117 mm forward', sourcing: 'Machined / Cut', status: 'Mass tune req.' },
  { itemNo: 30, partNumber: 'TD01-HW-FAST', name: 'M3 / M4 Standoffs, Collars & PTFE Washers', qty: 1, category: 'Hardware', material: 'Steel / PTFE', specification: '4× standoffs, collars, shim washers', sourcing: 'Fastener', status: 'Preliminary' },
];
