import React, { useEffect, useState } from 'react';
import { Scale, Calculator, AlertTriangle } from 'lucide-react';
import { HAND_SPECS, BASELINE_ELLIPSE_GEAR_SPECS } from '../../data/clockSpecifications';
import {
  computeRequiredCounterweightMass,
  evaluateGearBalance,
  evaluateHandBalance,
} from '../../simulation/counterbalance';

type HandChoice = 'hour' | 'minute' | 'second';

const HAND_DEFAULTS: Record<
  HandChoice,
  { forwardMassG: number; forwardCGRadiusMm: number; tailMomentGMm: number; cwRadiusMm: number }
> = {
  hour: { forwardMassG: 9.2, forwardCGRadiusMm: 34, tailMomentGMm: 42, cwRadiusMm: HAND_SPECS.hour.counterweightRadiusMm },
  minute: { forwardMassG: 11.8, forwardCGRadiusMm: 48, tailMomentGMm: 58, cwRadiusMm: HAND_SPECS.minute.counterweightRadiusMm },
  second: { forwardMassG: 4.1, forwardCGRadiusMm: 49, tailMomentGMm: 26, cwRadiusMm: HAND_SPECS.second.counterweightRadiusMm },
};

export const CounterbalancePhysicsLab: React.FC = () => {
  const [handChoice, setHandChoice] = useState<HandChoice>('minute');
  const [forwardMassG, setForwardMassG] = useState(HAND_DEFAULTS.minute.forwardMassG);
  const [forwardCGRadiusMm, setForwardCGRadiusMm] = useState(HAND_DEFAULTS.minute.forwardCGRadiusMm);
  const [tailMomentGMm, setTailMomentGMm] = useState(HAND_DEFAULTS.minute.tailMomentGMm);
  const [cwRadiusMm, setCwRadiusMm] = useState(HAND_DEFAULTS.minute.cwRadiusMm);
  const [cwMassG, setCwMassG] = useState(16.95);
  const [clockTiltDeg, setClockTiltDeg] = useState(90);
  const [handAngleDeg, setHandAngleDeg] = useState(90); // 90 deg = 3 o'clock (peak gravity torque!)
  const [gravitySim, setGravitySim] = useState(true);
  const [flopOffsetDeg, setFlopOffsetDeg] = useState(0);

  // Elliptical Gear Balancing State
  const [gearBodyMassG, setGearBodyMassG] = useState(18.5);
  const [pocketReliefMassG, setPocketReliefMassG] = useState(4.2);
  const [pocketOffsetMm] = useState(12.0);
  const [brassMassG, setBrassMassG] = useState(6.0);
  const [brassRadiusMm, setBrassRadiusMm] = useState(11.0);
  const [gearAngleDeg, setGearAngleDeg] = useState(0);

  const selectHand = (h: HandChoice) => {
    setHandChoice(h);
    const d = HAND_DEFAULTS[h];
    setForwardMassG(d.forwardMassG);
    setForwardCGRadiusMm(d.forwardCGRadiusMm);
    setTailMomentGMm(d.tailMomentGMm);
    setCwRadiusMm(d.cwRadiusMm);
    setCwMassG(computeRequiredCounterweightMass(d.forwardMassG, d.forwardCGRadiusMm, d.tailMomentGMm, d.cwRadiusMm));
  };

  const handEval = evaluateHandBalance({
    forwardMassG,
    forwardCGRadiusMm,
    existingTailMomentGMm: tailMomentGMm,
    counterweightRadiusMm: cwRadiusMm,
    counterweightMassG: cwMassG,
    handAngleRad: (handAngleDeg * Math.PI) / 180,
    clockTiltDeg,
  });

  const gearEval = evaluateGearBalance({
    gearBodyMassG,
    focalOffsetMm: BASELINE_ELLIPSE_GEAR_SPECS.refFocalOffsetMm,
    pocketReliefMassG,
    pocketOffsetFromCenterMm: pocketOffsetMm,
    brassWeightMassG: brassMassG,
    brassWeightRadiusMm: brassRadiusMm,
    gearAngleRad: (gearAngleDeg * Math.PI) / 180,
  });

  // Illustrative backlash flop visualization when unbalanced and gravity sim active
  useEffect(() => {
    if (!gravitySim) {
      setFlopOffsetDeg(0);
      return;
    }
    const maxBacklashDeg = 2.4;
    // Direction of gravity torque pushes forward-heavy hand downward (toward 6 o'clock)
    const dir = Math.sign(handEval.gravitationalTorqueMNm);
    const mag = Math.min(1, Math.abs(handEval.gravitationalTorqueMNm) / 1.5);
    setFlopOffsetDeg(dir * mag * maxBacklashDeg);
  }, [gravitySim, handEval.gravitationalTorqueMNm]);

  const spec = HAND_SPECS[handChoice];
  const displayAngle = handAngleDeg + flopOffsetDeg;
  const rad = (displayAngle * Math.PI) / 180;
  const tipX = Math.sin(rad) * spec.forwardLengthMm * 0.52;
  const tipY = -Math.cos(rad) * spec.forwardLengthMm * 0.52;
  const tailX = -Math.sin(rad) * cwRadiusMm * 0.52;
  const tailY = Math.cos(rad) * cwRadiusMm * 0.52;

  // Net CG location along hand axis
  const totalMass = forwardMassG + cwMassG + 1.5;
  const cgOffsetMm = handEval.netResidualMomentGMm / totalMass;
  const cgX = Math.sin(rad) * cgOffsetMm * 0.52;
  const cgY = -Math.cos(rad) * cgOffsetMm * 0.52;

  return (
    <div className="sublab-layout">
      <aside className="sublab-sidebar">
        <div className="panel-header">
          <div>
            <div className="mono-label">STATIC BALANCING PHYSICS</div>
            <h2 className="panel-title">Counterbalance Laboratory</h2>
          </div>
          <Scale size={15} className="accent-icon" />
        </div>

        <div className="validation-banner warn">
          <AlertTriangle size={14} />
          <span>
            Illustrative static gravitational moment model. Final counterweight masses require physical weighing of fabricated blades.
          </span>
        </div>

        <div className="btn-group" style={{ marginBottom: 10 }}>
          {(['hour', 'minute', 'second'] as const).map((h) => (
            <button
              key={h}
              type="button"
              className={`eng-btn ${handChoice === h ? 'active' : ''}`}
              onClick={() => selectHand(h)}
            >
              {h.toUpperCase()} ({HAND_SPECS[h].forwardLengthMm}mm)
            </button>
          ))}
        </div>

        <div className="control-stack">
          <label className="slider-field">
            <div className="spec-row"><span>Forward Blade Mass</span><strong className="mono">{forwardMassG.toFixed(1)} g</strong></div>
            <input type="range" min={1} max={30} step={0.1} value={forwardMassG} onChange={(e) => setForwardMassG(Number(e.target.value))} />
          </label>
          <label className="slider-field">
            <div className="spec-row"><span>Forward CG Radius</span><strong className="mono">{forwardCGRadiusMm.toFixed(1)} mm</strong></div>
            <input type="range" min={15} max={85} step={0.5} value={forwardCGRadiusMm} onChange={(e) => setForwardCGRadiusMm(Number(e.target.value))} />
          </label>
          <label className="slider-field">
            <div className="spec-row"><span>Existing Tail Moment</span><strong className="mono">{tailMomentGMm.toFixed(0)} g·mm</strong></div>
            <input type="range" min={0} max={200} step={2} value={tailMomentGMm} onChange={(e) => setTailMomentGMm(Number(e.target.value))} />
          </label>
          <label className="slider-field">
            <div className="spec-row"><span>Counterweight Radius</span><strong className="mono">{cwRadiusMm.toFixed(1)} mm</strong></div>
            <input type="range" min={10} max={45} step={0.5} value={cwRadiusMm} onChange={(e) => setCwRadiusMm(Number(e.target.value))} />
          </label>
          <label className="slider-field">
            <div className="spec-row"><span>Counterweight Mass</span><strong className="mono-accent">{cwMassG.toFixed(2)} g</strong></div>
            <input type="range" min={0} max={60} step={0.25} value={cwMassG} onChange={(e) => setCwMassG(Number(e.target.value))} />
          </label>
          <label className="slider-field">
            <div className="spec-row"><span>Hand Position Angle</span><strong className="mono">{handAngleDeg}°</strong></div>
            <input type="range" min={0} max={360} step={5} value={handAngleDeg} onChange={(e) => setHandAngleDeg(Number(e.target.value))} />
          </label>
          <label className="slider-field">
            <div className="spec-row"><span>Clock Tilt (90°=Wall)</span><strong className="mono">{clockTiltDeg}°</strong></div>
            <input type="range" min={0} max={90} step={5} value={clockTiltDeg} onChange={(e) => setClockTiltDeg(Number(e.target.value))} />
          </label>
          <label className="check-row">
            <input type="checkbox" checked={gravitySim} onChange={(e) => setGravitySim(e.target.checked)} />
            <span>Simulate Gravity Backlash Flop</span>
          </label>
        </div>

        <div className="btn-row" style={{ marginTop: 8 }}>
          <button
            type="button"
            className="eng-btn accent"
            onClick={() => setCwMassG(Number(handEval.requiredCounterweightMassG.toFixed(2)))}
          >
            <Calculator size={13} /> Auto-Balance ({handEval.requiredCounterweightMassG.toFixed(2)} g)
          </button>
          <button type="button" className="eng-btn" onClick={() => setCwMassG(0)}>
            Unbalanced Demo
          </button>
        </div>
      </aside>

      <div className="sublab-main">
        <div className="physics-grid">
          {/* HAND BALANCE VISUALIZER */}
          <div className="physics-card">
            <div className="pane-badge">HAND STATIC MOMENT & BACKLASH FLOP</div>
            <svg viewBox="-90 -75 180 150" className="physics-svg">
              <circle cx={0} cy={0} r={62} fill="none" stroke="#1E232A" strokeDasharray="3 2" />
              <line x1={-66} y1={0} x2={66} y2={0} stroke="#1B1E24" strokeWidth="0.6" />
              <line x1={0} y1={-66} x2={0} y2={66} stroke="#1B1E24" strokeWidth="0.6" />

              {/* Unflopped ideal position ghost */}
              {Math.abs(flopOffsetDeg) > 0.1 && (
                <line
                  x1={0}
                  y1={0}
                  x2={Math.sin((handAngleDeg * Math.PI) / 180) * spec.forwardLengthMm * 0.52}
                  y2={-Math.cos((handAngleDeg * Math.PI) / 180) * spec.forwardLengthMm * 0.52}
                  stroke="#7198AE"
                  strokeWidth="1"
                  strokeDasharray="2 2"
                />
              )}

              {/* Hand beam */}
              <line x1={tailX} y1={tailY} x2={tipX} y2={tipY} stroke="#DDE1E5" strokeWidth="3.2" strokeLinecap="round" />
              <circle cx={tailX} cy={tailY} r={Math.max(2.5, Math.min(7, cwMassG * 0.18))} fill="#B28A45" />
              <circle cx={0} cy={0} r={3.5} fill="#08090B" stroke="#7198AE" strokeWidth="1.2" />
              {/* Center of Gravity marker */}
              <circle cx={cgX} cy={cgY} r={2.6} fill={handEval.isBalanced ? '#4DA36D' : '#FF7020'} />
              <text x={cgX + 4} y={cgY - 4} fill={handEval.isBalanced ? '#4DA36D' : '#FF7020'} fontSize="5" fontFamily="JetBrains Mono">
                CG ({cgOffsetMm.toFixed(1)}mm)
              </text>
            </svg>

            <div className="spec-grid">
              <div className="spec-row"><span>Forward Moment</span><strong className="mono">{handEval.forwardMomentGMm.toFixed(1)} g·mm</strong></div>
              <div className="spec-row"><span>Rear Moment</span><strong className="mono">{handEval.rearMomentGMm.toFixed(1)} g·mm</strong></div>
              <div className="spec-row"><span>Net Residual Moment</span><strong className={handEval.isBalanced ? 'text-ok mono' : 'mono-accent'}>{handEval.netResidualMomentGMm.toFixed(1)} g·mm</strong></div>
              <div className="spec-row"><span>Gravitational Torque</span><strong className="mono">{handEval.gravitationalTorqueMNm.toFixed(3)} mN·m</strong></div>
              <div className="spec-row"><span>Status</span><strong className={handEval.isBalanced ? 'text-ok' : 'text-warn'}>{handEval.imbalanceDirection}</strong></div>
            </div>
          </div>

          {/* ELLIPTICAL GEAR FOCAL BALANCING */}
          <div className="physics-card">
            <div className="pane-badge">ELLIPTICAL GEAR FOCAL BALANCING (c = 12.52 MM)</div>
            <svg viewBox="-65 -42 130 84" className="physics-svg">
              {/* Ellipse shifted by -c = -12.52 from shaft focus (0,0) */}
              <ellipse cx={-12.52} cy={0} rx={31.29} ry={28.68} fill="rgba(56,62,72,0.45)" stroke="#999DA3" strokeWidth="0.9" />
              {/* Mass relief pockets on heavy -X side */}
              <circle cx={-12.52 - pocketOffsetMm} cy={0} r={Math.max(2, pocketReliefMassG * 1.1)} fill="#08090B" stroke="#7198AE" strokeWidth="0.6" strokeDasharray="1.5 1" />
              {/* Added brass weight on +X side */}
              <circle cx={brassRadiusMm} cy={0} r={Math.max(1.5, brassMassG * 0.55)} fill="#B28A45" stroke="#D6BC83" strokeWidth="0.6" />
              {/* Geometric center vs Shaft focus */}
              <circle cx={-12.52} cy={0} r={1.8} fill="none" stroke="#7198AE" strokeWidth="0.9" />
              <circle cx={0} cy={0} r={2.4} fill="#FF7020" />
              {/* Effective COM */}
              <circle cx={gearEval.effectiveCenterOfMassXMm} cy={0} r={2.0} fill="#4DA36D" />
              <text x={-12.52} y={-32} textAnchor="middle" fill="#7198AE" fontSize="4.2" fontFamily="JetBrains Mono">
                Geom Ctr (-12.52 mm) vs Focus Pivot (0,0)
              </text>
            </svg>

            <div className="control-stack">
              <label className="slider-field">
                <div className="spec-row"><span>Gear Polymer Body Mass</span><strong className="mono">{gearBodyMassG.toFixed(1)} g</strong></div>
                <input type="range" min={8} max={35} step={0.5} value={gearBodyMassG} onChange={(e) => setGearBodyMassG(Number(e.target.value))} />
              </label>
              <label className="slider-field">
                <div className="spec-row"><span>Mass-Relief Pocket Removal</span><strong className="mono">{pocketReliefMassG.toFixed(1)} g</strong></div>
                <input type="range" min={0} max={10} step={0.2} value={pocketReliefMassG} onChange={(e) => setPocketReliefMassG(Number(e.target.value))} />
              </label>
              <label className="slider-field">
                <div className="spec-row"><span>Added Brass Weight (+X)</span><strong className="mono-accent">{brassMassG.toFixed(1)} g</strong></div>
                <input type="range" min={0} max={25} step={0.2} value={brassMassG} onChange={(e) => setBrassMassG(Number(e.target.value))} />
              </label>
              <label className="slider-field">
                <div className="spec-row"><span>Brass Weight Radius</span><strong className="mono">{brassRadiusMm.toFixed(1)} mm</strong></div>
                <input type="range" min={6} max={16} step={0.5} value={brassRadiusMm} onChange={(e) => setBrassRadiusMm(Number(e.target.value))} />
              </label>
              <label className="slider-field">
                <div className="spec-row"><span>Gear Orientation Angle</span><strong className="mono">{gearAngleDeg}°</strong></div>
                <input type="range" min={0} max={360} step={5} value={gearAngleDeg} onChange={(e) => setGearAngleDeg(Number(e.target.value))} />
              </label>
            </div>

            <div className="spec-grid" style={{ marginTop: 8 }}>
              <div className="spec-row"><span>Raw Focal Imbalance</span><strong className="mono">{gearEval.rawUnbalancedMomentGMm.toFixed(1)} g·mm</strong></div>
              <div className="spec-row"><span>Net Residual Moment</span><strong className="mono-accent">{gearEval.netResidualMomentGMm.toFixed(1)} g·mm</strong></div>
              <div className="spec-row"><span>Required Brass Mass</span><strong className="mono">{gearEval.requiredBrassMassForZeroMomentG.toFixed(2)} g</strong></div>
              <div className="spec-row"><span>Gear Gravity Torque</span><strong className="mono">{gearEval.gravitationalTorqueMNm.toFixed(3)} mN·m</strong></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
