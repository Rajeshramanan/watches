# TIME DILATION — Hybrid Open-Heart Edition (`TD-02` / `TD-01`)

> **TIME IS CONSTANT. MOTION IS NOT.**  
> **Classical horology. Computational precision.**

TIME DILATION (`TD Engineering Lab`) is an interactive 3D horological engineering workstation built around two hardware architectures that produce the identical mathematical perception of time (`0.4286×` at 12 o’clock to `2.3333×` at 6 o’clock at $e=0.40$):

- **Option B — `TD-02` Hybrid Open-Heart *(Default Prototype Direction)***: Functional focus-pivoted `2`-gear elliptical seconds transmission exposed through a 360°-swept Open-Heart dial aperture with a visible front movement bridge, paired with `2` concealed miniature continuous steppers (`16T:48T` minute, `16T:64T` hour), protective acrylic front cover, ~`68 mm` preliminary depth target.
- **Option A — `TD-01` Full Mechanical *(Alternative Reference Architecture)***: Single constant-speed 1 RPM NEMA 17 stepper, GT2 1:1 belt, 60:1 minute & 12:1 hour spur reductions (`12` round gears), `6` focus-pivoted elliptical gears, ~`140 mm` preliminary depth.

> **Conceptual Clarification**: TIME DILATION is a purely **mechanical / mechatronic** representation of perceived duration, **not** relativistic time dilation.

---

## Local Installation & Launch

```bash
# 1. Install dependencies
npm install

# 2. Run development server
npm run dev

# 3. Run mathematical & cross-architecture unit tests (Vitest)
npm test

# 4. Run strict TypeScript check & production Vite build
npm run build

# 5. Run browser E2E & visual QA suite (Playwright)
npm run test:e2e
```

*(On Windows PowerShell where `npm.ps1` execution policy is restricted, use `npm.cmd` and `npx.cmd`.)*

---

## Architecture & Key Modules

```text
src/
├── architectures/
│   ├── architectureTypes.ts
│   ├── architectureRegistry.ts
│   ├── mechanical/mechanicalArchitecture.ts   # TD-01 Full Mechanical
│   └── hybrid/hybridArchitecture.ts           # TD-02 Hybrid Open-Heart (Default)
├── simulation/
│   ├── clockMath.ts               # Shared θ = 2·atan2(k·sin(φ/2), cos(φ/2)) kernel
│   ├── ellipseMath.ts             # Complete elliptic integral E(e²), focal radii, arc table
│   ├── gearKinematics.ts          # Focus-pivoted elliptical & spur meshing kinematics
│   ├── openHeartEnvelope.ts       # 360° swept tooth-tip locus & Open-Heart aperture contours
│   ├── transmission.ts            # Option A single-motor 1:60:720 mechanical chain
│   ├── hybridTransmission.ts      # Option B mixed mechanical/electronic solver (α invariant)
│   ├── electronicTransmission.ts  # Reusable firmware trajectory, quantization & backlash module
│   ├── motorModel.ts              # 1/16, 1/32, 1/64 pulse frequency & quantization
│   ├── counterbalance.ts          # Static balancing equations for hands & gears
│   └── simulationClock.ts         # Single canonical unwrapped simulation clock
├── geometry/                      # Procedural Three.js BufferGeometry builders in mm
├── scenes/                        # ClockAssembly (A), HybridAssembly (B), UnifiedClockAssembly, ClockViewport
├── features/
│   ├── architectureSwitcher/      # Persistent upper-left A / B selector + hover card
│   ├── mechanicalHeart/           # Mechanical Heart focus mode, Time Microscope & Dial Designer
│   ├── overview/                  # Viewport-first Overview ("TIME, REENGINEERED.")
│   ├── engineeringLab/            # Assembly CAD workspace, dynamic Component Explorer, Inspector, Telemetry
│   ├── comparisonMode/            # Synchronized Option A vs Option B 3D comparison & matrix
│   ├── dynamics/                  # Side-by-side linear vs dilated clocks, Mechanical Heart, Gear & Counterbalance Labs
│   ├── engineering/               # Transmission, Electronics/Homing, Coaxial Shafts, Z-Stack, Validation, Docs
│   └── manufacturing/             # Per-architecture FDM print beds, TD-RIG-01, BOM & exports
├── stores/                        # Zustand simulation, architecture, assembly, viewport, settings stores
├── utilities/exports.ts           # PNG, SVG (250 mm), CSV, JSON, GLB, validated STL exports
└── tests/                         # Vitest unit suites (clockMath, gearKinematics, crossArchitecture)
```

---

## Verification Status

- **Automated Unit Tests (`npm test`)**: 3 test files, 14 tests covering `e=0` equivalence, all 12 reference dial angles, 60 symmetric ticks, `0.4286×`–`2.3333×` speed ratios, constant `r_in + r_out = 2a` & equal arc-length rolling, `1:60:720` shaft speeds, cross-architecture hand-angle identity across A/B/C, and distinct architecture registries.
- **Visualization-Grade vs Validated Geometry**: Elliptical and spur gear tooth flanks are visualization-grade approximations along exact analytical pitch curves (`4aE(e²) = Nπm`). The `TD-RIG-01` tolerance test baseplate and `15.9–16.3 mm` bearing calibration coupon provide dedicated printable STL exports for physical calibration.
- **Unresolved Physical Questions**: Non-circular rack-cutter envelope tooth validation, full solid-body CAD bridge interference checks, physical NEMA 17 torque margin testing, empirical counterweight mass measurement, and long-term FDM polymer wear remain open for physical prototyping.
