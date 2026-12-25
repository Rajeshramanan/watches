import React, { useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { BEARING_CATALOG, COAXIAL_SHAFT_SPECS } from '../../data/clockSpecifications';
import { createBearingGeometry, createHollowCylinderGeometry } from '../../geometry/bearingGeometry';
import { createHollowShaftGeometry, createSolidShaftGeometry } from '../../geometry/shaftGeometry';

type ShaftViewStyle = 'assembled' | 'transparent' | 'exploded' | 'axialSection';

const CoaxialScene3D: React.FC<{
  viewStyle: ShaftViewStyle;
  spinSecond: boolean;
  spinMinute: boolean;
  spinHour: boolean;
  showPtfe: boolean;
  selectedBearing: keyof typeof BEARING_CATALOG;
}> = ({ viewStyle, spinSecond, spinMinute, spinHour, showPtfe }) => {
  const secRef = useRef<THREE.Mesh>(null);
  const minRef = useRef<THREE.Mesh>(null);
  const hrRef = useRef<THREE.Mesh>(null);

  const geoms = useMemo(() => {
    return {
      secRod: createSolidShaftGeometry(3, 68, 36),
      minTube: createHollowShaftGeometry(4, 6, 52, 49),
      hrTube: createHollowShaftGeometry(8, 10, 36, 62),
      b623: createBearingGeometry(3, 10, 4),
      b686: createBearingGeometry(6, 13, 5),
      b6800: createBearingGeometry(10, 19, 5),
      bush34: createHollowCylinderGeometry(3, 4, 4, 0),
      bush68: createHollowCylinderGeometry(6, 8, 5, 0),
      ptfe1: createHollowCylinderGeometry(3.2, 7.5, 0.8, 0),
      ptfe2: createHollowCylinderGeometry(6.2, 11.5, 0.8, 0),
    };
  }, []);

  useFrame((_, delta) => {
    if (spinSecond && secRef.current) secRef.current.rotation.z -= delta * 2.0;
    if (spinMinute && minRef.current) minRef.current.rotation.z -= delta * 0.7;
    if (spinHour && hrRef.current) hrRef.current.rotation.z -= delta * 0.25;
  });

  const clipPlanes = useMemo(() => {
    if (viewStyle !== 'axialSection') return [];
    return [new THREE.Plane(new THREE.Vector3(0, -1, 0), 0)];
  }, [viewStyle]);

  const explode = viewStyle === 'exploded' ? 1 : 0;
  const transparent = viewStyle === 'transparent';

  return (
    <>
      <color attach="background" args={['#0B0D10']} />
      <ambientLight intensity={0.6} />
      <directionalLight position={[60, 80, 120]} intensity={1.6} />
      <directionalLight position={[-60, -40, 60]} intensity={0.6} color="#7198AE" />
      <OrbitControls enableDamping target={[0, 0, 68]} />

      <group rotation={[0, -Math.PI / 3, 0]} position={[0, 0, 0]}>
        {/* Seconds 3 mm solid stainless rod */}
        <mesh ref={secRef} geometry={geoms.secRod} position={[0, 0, -explode * 22]}>
          <meshStandardMaterial
            color={COAXIAL_SHAFT_SPECS.secondRod.axisColor}
            metalness={0.55}
            roughness={0.28}
            clippingPlanes={clipPlanes}
            side={THREE.DoubleSide}
          />
        </mesh>

        {/* Minute 6/4 mm hollow tube */}
        <mesh ref={minRef} geometry={geoms.minTube} position={[0, 0, 0]}>
          <meshStandardMaterial
            color={COAXIAL_SHAFT_SPECS.minuteTube.axisColor}
            metalness={0.65}
            roughness={0.32}
            transparent={transparent}
            opacity={transparent ? 0.45 : 1}
            clippingPlanes={clipPlanes}
            side={THREE.DoubleSide}
          />
        </mesh>

        {/* Hour 10/8 mm hollow tube */}
        <mesh ref={hrRef} geometry={geoms.hrTube} position={[0, 0, explode * 22]}>
          <meshStandardMaterial
            color={COAXIAL_SHAFT_SPECS.hourTube.axisColor}
            metalness={0.75}
            roughness={0.28}
            transparent={transparent}
            opacity={transparent ? 0.36 : 1}
            clippingPlanes={clipPlanes}
            side={THREE.DoubleSide}
          />
        </mesh>

        {/* External Ball Bearings: 623ZZ (Z=36), 686ZZ (Z=48), 6800ZZ (Z=82) */}
        <mesh geometry={geoms.b623} position={[0, 0, 36 - explode * 28]}>
          <meshStandardMaterial color="#DDE1E5" metalness={0.92} roughness={0.18} clippingPlanes={clipPlanes} side={THREE.DoubleSide} />
        </mesh>
        <mesh geometry={geoms.b686} position={[0, 0, 48 - explode * 10]}>
          <meshStandardMaterial color="#DDE1E5" metalness={0.92} roughness={0.18} clippingPlanes={clipPlanes} side={THREE.DoubleSide} />
        </mesh>
        <mesh geometry={geoms.b6800} position={[0, 0, 82 + explode * 28]}>
          <meshStandardMaterial color="#DDE1E5" metalness={0.92} roughness={0.18} clippingPlanes={clipPlanes} side={THREE.DoubleSide} />
        </mesh>

        {/* Internal Nested Sleeve Bushings */}
        <mesh geometry={geoms.bush34} position={[0, 0, 50 - explode * 6]}>
          <meshStandardMaterial color="#D6BC83" metalness={0.65} roughness={0.35} clippingPlanes={clipPlanes} side={THREE.DoubleSide} />
        </mesh>
        <mesh geometry={geoms.bush68} position={[0, 0, 62 + explode * 8]}>
          <meshStandardMaterial color="#D6BC83" metalness={0.65} roughness={0.35} clippingPlanes={clipPlanes} side={THREE.DoubleSide} />
        </mesh>

        {/* PTFE Thrust Washers */}
        {showPtfe && (
          <>
            <mesh geometry={geoms.ptfe1} position={[0, 0, 93.2 + explode * 14]}>
              <meshStandardMaterial color="#EAECEF" roughness={0.45} metalness={0.05} clippingPlanes={clipPlanes} side={THREE.DoubleSide} />
            </mesh>
            <mesh geometry={geoms.ptfe2} position={[0, 0, 96.1 + explode * 18]}>
              <meshStandardMaterial color="#EAECEF" roughness={0.45} metalness={0.05} clippingPlanes={clipPlanes} side={THREE.DoubleSide} />
            </mesh>
          </>
        )}
      </group>
    </>
  );
};

export const CoaxialShaftLab: React.FC = () => {
  const [viewStyle, setViewStyle] = useState<ShaftViewStyle>('transparent');
  const [spinSecond, setSpinSecond] = useState(true);
  const [spinMinute, setSpinMinute] = useState(true);
  const [spinHour, setSpinHour] = useState(true);
  const [showPtfe, setShowPtfe] = useState(true);
  const [selectedBearing, setSelectedBearing] = useState<keyof typeof BEARING_CATALOG>('623ZZ');

  const bearingInfo = BEARING_CATALOG[selectedBearing];

  return (
    <div className="sublab-layout">
      <aside className="sublab-sidebar">
        <div className="panel-header">
          <div>
            <div className="mono-label">AXIS C CONCENTRIC STACK</div>
            <h2 className="panel-title">Coaxial Shaft Engineering</h2>
          </div>
        </div>

        <div className="validation-banner ok">
          <span>
            External ball bearings support outer surfaces only: 623ZZ on Ø3 mm rod, 686ZZ on Ø6 mm tube, 6800ZZ on Ø10 mm tube. Nested sleeve bushings (3×4, 6×8) isolate internal tubes.
          </span>
        </div>

        <div className="control-stack">
          <div className="mono-label">INSPECTION MODE</div>
          <div className="btn-grid">
            {([
              ['assembled', 'Assembled'],
              ['transparent', 'Transparent'],
              ['exploded', 'Exploded'],
              ['axialSection', 'Axial Cut'],
            ] as const).map(([id, lbl]) => (
              <button
                key={id}
                type="button"
                className={`eng-btn ${viewStyle === id ? 'active' : ''}`}
                onClick={() => setViewStyle(id)}
              >
                {lbl}
              </button>
            ))}
          </div>

          <div className="mono-label" style={{ marginTop: 10 }}>INDEPENDENT AXIS TEST</div>
          <label className="check-row">
            <input type="checkbox" checked={spinSecond} onChange={(e) => setSpinSecond(e.target.checked)} />
            <span style={{ color: '#FF7020' }}>Seconds Rod (Ø3.0 × 68 mm)</span>
          </label>
          <label className="check-row">
            <input type="checkbox" checked={spinMinute} onChange={(e) => setSpinMinute(e.target.checked)} />
            <span style={{ color: '#7198AE' }}>Minute Tube (Ø6/Ø4 × 52 mm)</span>
          </label>
          <label className="check-row">
            <input type="checkbox" checked={spinHour} onChange={(e) => setSpinHour(e.target.checked)} />
            <span style={{ color: '#B28A45' }}>Hour Tube (Ø10/Ø8 × 36 mm)</span>
          </label>
          <label className="check-row">
            <input type="checkbox" checked={showPtfe} onChange={(e) => setShowPtfe(e.target.checked)} />
            <span>PTFE Thrust Washers</span>
          </label>

          <div className="mono-label" style={{ marginTop: 10 }}>BEARING & BUSHING CATALOG</div>
          <div className="btn-grid">
            {(Object.keys(BEARING_CATALOG) as Array<keyof typeof BEARING_CATALOG>).map((key) => (
              <button
                key={key}
                type="button"
                className={`mini-btn ${selectedBearing === key ? 'active' : ''}`}
                onClick={() => setSelectedBearing(key)}
              >
                {key}
              </button>
            ))}
          </div>

          <div className="spec-grid" style={{ marginTop: 8 }}>
            <div className="spec-row"><span>Code</span><strong className="mono-accent">{bearingInfo.code}</strong></div>
            <div className="spec-row"><span>Bore (ID)</span><strong className="mono">{bearingInfo.boreMm} mm</strong></div>
            <div className="spec-row"><span>Outer Dia (OD)</span><strong className="mono">{bearingInfo.odMm} mm</strong></div>
            <div className="spec-row"><span>Width / Length</span><strong className="mono">{bearingInfo.widthMm} mm</strong></div>
          </div>
          <p className="muted-p">{bearingInfo.type}</p>

          <div className="mono-label" style={{ marginTop: 8 }}>RADIAL CLEARANCES</div>
          <div className="spec-grid">
            <div className="spec-row"><span>Rod Ø3 vs Min ID Ø4</span><strong className="mono">0.50 mm radial (3×4 bushing)</strong></div>
            <div className="spec-row"><span>Min OD Ø6 vs Hr ID Ø8</span><strong className="mono">1.00 mm radial (6×8 bushing)</strong></div>
            <div className="spec-row"><span>Axial Play Target</span><strong className="mono">0.15–0.25 mm (PTFE shim)</strong></div>
          </div>
        </div>
      </aside>

      <div className="sublab-main">
        <div className="shaftlab-split">
          <div className="gearlab-3d-pane">
            <div className="pane-badge">COAXIAL 3D SHAFT & BEARING ASSEMBLY</div>
            <Canvas gl={{ localClippingEnabled: true }} camera={{ position: [45, 28, 120], fov: 36 }}>
              <CoaxialScene3D
                viewStyle={viewStyle}
                spinSecond={spinSecond}
                spinMinute={spinMinute}
                spinHour={spinHour}
                showPtfe={showPtfe}
                selectedBearing={selectedBearing}
              />
            </Canvas>
          </div>

          <div className="gearlab-2d-pane">
            <div className="pane-badge">RADIAL CROSS-SECTION SCHEMATIC (ALL DIMENSIONS MM)</div>
            <svg viewBox="-26 -22 52 44" className="gearlab-svg">
              {/* Outer Hour Bearing 6800ZZ (OD 19, ID 10) */}
              <circle cx={0} cy={0} r={9.5} fill="rgba(221,225,229,0.08)" stroke="#646A72" strokeWidth="0.35" strokeDasharray="1 0.8" />
              {/* Hour Tube (OD 10, ID 8) */}
              <circle cx={0} cy={0} r={5} fill="rgba(178,138,69,0.22)" stroke="#B28A45" strokeWidth="0.5" />
              <circle cx={0} cy={0} r={4} fill="#0B0D10" stroke="#B28A45" strokeWidth="0.3" />
              {/* Sleeve Bushing 6x8 */}
              <circle cx={0} cy={0} r={4} fill="none" stroke="#D6BC83" strokeWidth="0.9" opacity={0.45} />
              {/* Minute Tube (OD 6, ID 4) */}
              <circle cx={0} cy={0} r={3} fill="rgba(113,152,174,0.25)" stroke="#7198AE" strokeWidth="0.5" />
              <circle cx={0} cy={0} r={2} fill="#0B0D10" stroke="#7198AE" strokeWidth="0.3" />
              {/* Sleeve Bushing 3x4 */}
              <circle cx={0} cy={0} r={2} fill="none" stroke="#D6BC83" strokeWidth="0.45" opacity={0.55} />
              {/* Seconds Rod (OD 3) */}
              <circle cx={0} cy={0} r={1.5} fill="rgba(255,112,32,0.45)" stroke="#FF7020" strokeWidth="0.45" />

              <text x={0} y={-16} textAnchor="middle" fill="#999DA3" fontSize="2.1" fontFamily="JetBrains Mono">
                6800ZZ OD 19 mm
              </text>
              <text x={0} y={14} textAnchor="middle" fill="#B28A45" fontSize="1.9" fontFamily="JetBrains Mono">
                Hr Ø10/8 | Min Ø6/4 | Sec Ø3
              </text>
              <text x={0} y={18} textAnchor="middle" fill="#7198AE" fontSize="1.6" fontFamily="JetBrains Mono">
                No 623ZZ inside Ø4 · No 686ZZ inside Ø8
              </text>
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
};
