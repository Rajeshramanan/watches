import React, { useState } from 'react';
import {
  Crosshair,
  Flame,
  Heart,
  Shield,
  Sparkles,
  Zap,
} from 'lucide-react';
import { FinishVariant } from '../../data/clockSpecifications';
import { computeHybridTransmission } from '../../simulation/hybridTransmission';
import { computeOpenHeartEnvelope } from '../../simulation/openHeartEnvelope';
import {
  ApertureShape,
  BridgeFinish,
  EllipticalGearFinish,
  ExhibitionLevel,
  HybridDialMode,
  useArchitectureStore,
} from '../../stores/architectureStore';
import { useAssemblyStore } from '../../stores/assemblyStore';
import { useSettingsStore } from '../../stores/settingsStore';
import { useSimulationStore } from '../../stores/simulationStore';
import { useViewportStore } from '../../stores/viewportStore';

const PLACEMENT_PRESETS: Array<{ label: string; alphaDeg: number }> = [
  { label: 'Right (0°)', alphaDeg: 0 },
  { label: 'Lower-Right (-22°)', alphaDeg: -22 },
  { label: 'Lower-Left (-158°)', alphaDeg: -158 },
  { label: 'Left (180°)', alphaDeg: 180 },
  { label: 'Upper (+45°)', alphaDeg: 45 },
];

export const MechanicalHeartPanel: React.FC<{ onClose?: () => void }> = ({ onClose }) => {
  const [revealAnimating, setRevealAnimating] = useState(false);

  const activeArch = useArchitectureStore((s) => s.activeArchitecture);
  const hybridDialMode = useArchitectureStore((s) => s.hybridDialMode);
  const setHybridDialMode = useArchitectureStore((s) => s.setHybridDialMode);
  const openHeartAlphaDeg = useArchitectureStore((s) => s.openHeartAlphaDeg);
  const setOpenHeartAlphaDeg = useArchitectureStore((s) => s.setOpenHeartAlphaDeg);
  const apertureShape = useArchitectureStore((s) => s.apertureShape);
  const setApertureShape = useArchitectureStore((s) => s.setApertureShape);
  const exhibitionLevel = useArchitectureStore((s) => s.exhibitionLevel);
  const setExhibitionLevel = useArchitectureStore((s) => s.setExhibitionLevel);
  const apertureMarginMm = useArchitectureStore((s) => s.apertureMarginMm);
  const setApertureMarginMm = useArchitectureStore((s) => s.setApertureMarginMm);
  const ellipticalGearFinish = useArchitectureStore((s) => s.ellipticalGearFinish);
  const setEllipticalGearFinish = useArchitectureStore((s) => s.setEllipticalGearFinish);
  const bridgeFinish = useArchitectureStore((s) => s.bridgeFinish);
  const setBridgeFinish = useArchitectureStore((s) => s.setBridgeFinish);
  const showProtectiveCover = useArchitectureStore((s) => s.showProtectiveCover);
  const setShowProtectiveCover = useArchitectureStore((s) => s.setShowProtectiveCover);

  const mechanicalHeartMode = useArchitectureStore((s) => s.mechanicalHeartMode);
  const setMechanicalHeartMode = useArchitectureStore((s) => s.setMechanicalHeartMode);
  const mechanicalHeartStyle = useArchitectureStore((s) => s.mechanicalHeartStyle);
  const setMechanicalHeartStyle = useArchitectureStore((s) => s.setMechanicalHeartStyle);
  const showEnvelopeOverlay = useArchitectureStore((s) => s.showEnvelopeOverlay);
  const setShowEnvelopeOverlay = useArchitectureStore((s) => s.setShowEnvelopeOverlay);
  const followPowerActive = useArchitectureStore((s) => s.followPowerActive);
  const setFollowPowerActive = useArchitectureStore((s) => s.setFollowPowerActive);
  const handHighlightFocus = useArchitectureStore((s) => s.handHighlightFocus);
  const setHandHighlightFocus = useArchitectureStore((s) => s.setHandHighlightFocus);

  const finishVariant = useSettingsStore((s) => s.finishVariant);
  const setFinishVariant = useSettingsStore((s) => s.setFinishVariant);

  const uiSimSec = useSimulationStore((s) => s.uiSimulationSeconds);
  const eccentricity = useSimulationStore((s) => s.eccentricity);
  const speedMultiplier = useSimulationStore((s) => s.speedMultiplier);
  const setSpeedMultiplier = useSimulationStore((s) => s.setSpeedMultiplier);
  const setPlaying = useSimulationStore((s) => s.setPlaying);

  const sixtySecondMode = useViewportStore((s) => s.sixtySecondMode);
  const setSixtySecondMode = useViewportStore((s) => s.setSixtySecondMode);
  const triggerCameraPreset = useViewportStore((s) => s.triggerCameraPreset);
  const selectComponent = useAssemblyStore((s) => s.selectComponent);

  const txB = computeHybridTransmission(uiSimSec, eccentricity, openHeartAlphaDeg);
  const pair = txB.ellipticalSecondPair;
  const envelope = computeOpenHeartEnvelope({
    alphaDeg: openHeartAlphaDeg,
    shape: apertureShape,
    exhibitionLevel,
    marginMm: apertureMarginMm,
    eccentricity,
  });

  const handleToggleMechanicalHeart = () => {
    const next = !mechanicalHeartMode;
    setMechanicalHeartMode(next);
    if (next) {
      setHybridDialMode('open-heart');
      triggerCameraPreset('openHeart');
    } else {
      triggerCameraPreset('reset');
    }
  };

  const handleRevealHeart = () => {
    if (revealAnimating) return;
    setRevealAnimating(true);
    setHybridDialMode('closed');
    triggerCameraPreset('openHeart');
    setTimeout(() => {
      setHybridDialMode('transparent');
    }, 380);
    setTimeout(() => {
      setHybridDialMode('open-heart');
      setMechanicalHeartMode(true);
      setRevealAnimating(false);
    }, 900);
  };

  const handleHandFocus = (hand: 'none' | 'second' | 'minute' | 'hour') => {
    setHandHighlightFocus(hand);
    if (hand === 'second') selectComponent('elliptical-second-out');
    else if (hand === 'minute') selectComponent('hyb-min-motor');
    else if (hand === 'hour') selectComponent('hyb-hr-motor');
    else selectComponent(null);
  };

  // Coordinates for Time Microscope SVG centered near the contact point
  const scale = 1.65;
  const midX = (pair.contactFromInputMm.x + txB.shaftSCoordsMm.xMm) * 0.15;
  const cx1 = 115 - 32;
  const cy1 = 56;
  const cx2 = 115 + 32;
  const cy2 = 56;
  const r1Ratio = pair.inputFocalRadiusMm / (pair.inputFocalRadiusMm + pair.outputFocalRadiusMm);
  const contactX = cx1 + (cx2 - cx1) * r1Ratio;
  const contactY = 56;
  void midX;
  void scale;

  return (
    <div className="mechanical-heart-panel">
      <div className="mh-header">
        <div>
          <div className="mono-label">TD-02 · THE OPEN HEART</div>
          <h3 className="panel-title">Mechanical Heart & Dial Designer</h3>
        </div>
        <div className="btn-row">
          <button
            type="button"
            className={`eng-btn ${mechanicalHeartMode ? 'accent' : ''}`}
            onClick={handleToggleMechanicalHeart}
            disabled={activeArch !== 'B'}
          >
            <Heart size={12} /> {mechanicalHeartMode ? 'Exit Focus' : 'Mechanical Heart'}
          </button>
          {onClose && (
            <button type="button" className="mini-btn" onClick={onClose}>
              Close
            </button>
          )}
        </div>
      </div>

      {activeArch !== 'B' ? (
        <p className="muted-p" style={{ marginTop: 8 }}>
          Open-Heart exhibition window and dial configurator apply to Option B (TD-02 Hybrid Open-Heart).
          Switch to B — Hybrid in the top-left switcher to configure the front mechanical aperture.
        </p>
      ) : (
        <div className="mh-sections">
          {/* Interactive Actions */}
          <div className="mh-block">
            <div className="mono-label">CREATIVE INTERACTIONS</div>
            <div className="btn-grid-2" style={{ marginTop: 6 }}>
              <button
                type="button"
                className={`eng-btn ${revealAnimating ? 'active' : ''}`}
                onClick={handleRevealHeart}
              >
                <Sparkles size={12} /> {revealAnimating ? 'Revealing...' : 'Reveal the Heart'}
              </button>
              <button
                type="button"
                className={`eng-btn ${followPowerActive ? 'accent' : ''}`}
                onClick={() => setFollowPowerActive(!followPowerActive)}
              >
                <Zap size={12} /> {followPowerActive ? 'Tracing Power' : 'Follow the Power'}
              </button>
              <button
                type="button"
                className={`eng-btn ${sixtySecondMode ? 'active' : ''}`}
                onClick={() => {
                  setSixtySecondMode(!sixtySecondMode);
                  setSpeedMultiplier(1);
                  setPlaying(true);
                }}
              >
                <Flame size={12} /> 60s Cycle Demo
              </button>
              <button
                type="button"
                className={`eng-btn ${showEnvelopeOverlay ? 'active' : ''}`}
                onClick={() => setShowEnvelopeOverlay(!showEnvelopeOverlay)}
              >
                <Crosshair size={12} /> {showEnvelopeOverlay ? 'Pitch Overlays On' : 'Overlays Off'}
              </button>
            </div>

            {/* Style + Slow Motion */}
            <div className="mh-inline-row" style={{ marginTop: 8 }}>
              <div className="btn-group">
                {(['cinematic', 'engineering'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    className={`mini-btn ${mechanicalHeartStyle === st ? 'active' : ''}`}
                    onClick={() => setMechanicalHeartStyle(st)}
                  >
                    {st === 'cinematic' ? 'Cinematic' : 'Engineering'}
                  </button>
                ))}
              </div>
              <div className="btn-group">
                {[0.25, 0.5, 1, 2].map((spd) => (
                  <button
                    key={spd}
                    type="button"
                    className={`mini-btn ${speedMultiplier === spd ? 'active' : ''}`}
                    onClick={() => setSpeedMultiplier(spd)}
                  >
                    {spd}×
                  </button>
                ))}
              </div>
            </div>
            <p className="muted-micro">
              Reveal transitions Dial Configuration visually (closed → transparent → open-heart); not a physical motorized aperture.
            </p>
          </div>

          {/* Mechanical vs Electronic Hand Inspector */}
          <div className="mh-block">
            <div className="mono-label">MECHANICAL VS ELECTRONIC HYBRID AXES</div>
            <div className="btn-group" style={{ marginTop: 6 }}>
              {(
                [
                  ['none', 'All Axes'],
                  ['second', 'Sec · Elliptical'],
                  ['minute', 'Min · Elec 3:1'],
                  ['hour', 'Hr · Elec 4:1'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  className={`mini-btn ${handHighlightFocus === id ? 'active' : ''}`}
                  onClick={() => handleHandFocus(id)}
                >
                  {label}
                </button>
              ))}
            </div>
            <p className="muted-micro" style={{ marginTop: 4 }}>
              {handHighlightFocus === 'second'
                ? 'Seconds axis: constant 1 RPM stepper mechanically dilated via 40T m=1.5 focus-pivoted elliptical gear pair.'
                : handHighlightFocus === 'minute'
                  ? 'Minute axis: concealed miniature stepper + 16T:48T circular gear pair driven by firmware theta(t).'
                  : handHighlightFocus === 'hour'
                    ? 'Hour axis: concealed miniature stepper + 16T:64T circular gear pair driven by firmware theta(t).'
                    : 'Select a hand axis above to isolate its mechanical elliptical or concealed electronic drive train.'}
            </p>
          </div>

          {/* Time Microscope SVG */}
          <div className="mh-block">
            <div className="spec-row">
              <span className="mono-label">TIME MICROSCOPE · MESH CONTACT</span>
              <strong className="mono-accent">{pair.velocityRatio.toFixed(4)}×</strong>
            </div>
            <svg viewBox="0 0 230 112" className="time-microscope-svg">
              <rect x="1" y="1" width="228" height="110" rx="4" fill="#0B0E12" stroke="#24282E" />
              {/* Shaft Centre Distance line */}
              <line x1={cx1} y1={cy1} x2={cx2} y2={cy2} stroke="#59636F" strokeDasharray="3 2" />
              {/* Elliptical pitch outlines (schematic scaled representation of rotating foci) */}
              <ellipse
                cx={cx1 + (pair.inputFocalRadiusMm - 31.3) * 0.45}
                cy={cy1}
                rx={24}
                ry={22}
                fill="rgba(212,163,89,0.10)"
                stroke="#D4A359"
                strokeWidth="1.2"
                transform={`rotate(${((pair.inputGearRotationZ * 180) / Math.PI).toFixed(1)} ${cx1} ${cy1})`}
              />
              <ellipse
                cx={cx2 - (pair.outputFocalRadiusMm - 31.3) * 0.45}
                cy={cy2}
                rx={24}
                ry={22}
                fill="rgba(255,107,37,0.12)"
                stroke="#FF6B25"
                strokeWidth="1.2"
                transform={`rotate(${((pair.outputGearRotationZ * 180) / Math.PI).toFixed(1)} ${cx2} ${cy2})`}
              />
              {/* Focal radii */}
              <line x1={cx1} y1={cy1} x2={contactX} y2={contactY} stroke="#D4A359" strokeWidth="1.5" />
              <line x1={contactX} y1={contactY} x2={cx2} y2={cy2} stroke="#FF6B25" strokeWidth="1.5" />
              {/* Tangent line */}
              <line x1={contactX} y1={contactY - 24} x2={contactX} y2={contactY + 24} stroke="#63B3D5" strokeDasharray="2 2" />
              {/* Foci & Contact Markers */}
              <circle cx={cx1} cy={cy1} r="3" fill="#DDE1E5" />
              <circle cx={cx2} cy={cy2} r="3" fill="#DDE1E5" />
              <circle cx={contactX} cy={contactY} r="3.5" fill="#FF6B25" />
              <text x="10" y="16" fill="#9BA4AE" fontSize="8" fontFamily="JetBrains Mono">
                r_in={pair.inputFocalRadiusMm.toFixed(2)}mm · r_out={pair.outputFocalRadiusMm.toFixed(2)}mm
              </text>
              <text x="10" y="102" fill="#646A72" fontSize="8" fontFamily="JetBrains Mono">
                ω_in=6.00°/s → ω_out={(6 * pair.velocityRatio).toFixed(2)}°/s · CD={pair.pitchRadiusSumMm.toFixed(2)}mm
              </text>
            </svg>
          </div>

          {/* Dial Configuration & Aperture Geometry */}
          <div className="mh-block">
            <div className="mono-label">DIAL CONFIGURATION & EXHIBITION</div>
            <div className="btn-group" style={{ marginTop: 6 }}>
              {(
                [
                  ['closed', 'Closed'],
                  ['open-heart', 'Open-Heart'],
                  ['skeleton', 'Skeleton'],
                  ['transparent', 'Transparent'],
                ] as Array<[HybridDialMode, string]>
              ).map(([mode, lbl]) => (
                <button
                  key={mode}
                  type="button"
                  className={`mini-btn ${hybridDialMode === mode ? 'active' : ''}`}
                  onClick={() => setHybridDialMode(mode)}
                >
                  {lbl}
                </button>
              ))}
            </div>

            <div className="mono-label" style={{ marginTop: 8 }}>OPEN-HEART APERTURE SHAPE</div>
            <div className="btn-group" style={{ marginTop: 4 }}>
              {(
                [
                  ['double-lobed', 'Double-Lobed'],
                  ['capsule', 'Capsule'],
                  ['asymmetric', 'Asymmetric'],
                ] as Array<[ApertureShape, string]>
              ).map(([shp, lbl]) => (
                <button
                  key={shp}
                  type="button"
                  className={`mini-btn ${apertureShape === shp ? 'active' : ''}`}
                  onClick={() => setApertureShape(shp)}
                >
                  {lbl}
                </button>
              ))}
            </div>

            <div className="mono-label" style={{ marginTop: 8 }}>EXHIBITION EXPOSURE</div>
            <div className="btn-group" style={{ marginTop: 4 }}>
              {(
                [
                  ['full', 'Full Pair'],
                  ['partial', 'Partial'],
                  ['tooth-contact', 'Mesh Contact'],
                ] as Array<[ExhibitionLevel, string]>
              ).map(([lvl, lbl]) => (
                <button
                  key={lvl}
                  type="button"
                  className={`mini-btn ${exhibitionLevel === lvl ? 'active' : ''}`}
                  onClick={() => setExhibitionLevel(lvl)}
                >
                  {lbl}
                </button>
              ))}
            </div>

            <label className="slider-field" style={{ marginTop: 8 }}>
              <div className="spec-row">
                <span>Aperture Margin</span>
                <strong className="mono">{apertureMarginMm.toFixed(1)} mm</strong>
              </div>
              <input
                type="range"
                min={0.5}
                max={6.0}
                step={0.5}
                value={apertureMarginMm}
                onChange={(e) => setApertureMarginMm(Number(e.target.value))}
              />
            </label>
          </div>

          {/* Open-Heart Mechanism Placement alpha */}
          <div className="mh-block">
            <div className="spec-row">
              <span className="mono-label">OPEN-HEART PLACEMENT α</span>
              <strong className="mono-accent">
                {openHeartAlphaDeg}° ({envelope.fitsInsideVisibleDial ? 'Within Ø242' : 'Near Rim'})
              </strong>
            </div>
            <input
              type="range"
              min={-180}
              max={180}
              step={1}
              value={openHeartAlphaDeg}
              onChange={(e) => setOpenHeartAlphaDeg(Number(e.target.value))}
              style={{ width: '100%', marginTop: 4 }}
            />
            <div className="chip-list" style={{ marginTop: 4 }}>
              {PLACEMENT_PRESETS.map((p) => (
                <button
                  key={p.alphaDeg}
                  type="button"
                  className={`part-chip ${openHeartAlphaDeg === p.alphaDeg ? 'active' : ''}`}
                  onClick={() => setOpenHeartAlphaDeg(p.alphaDeg)}
                >
                  {p.label}
                </button>
              ))}
            </div>
            <p className="muted-micro" style={{ marginTop: 4 }}>
              Parametric placement study: repositioning S around C recalculates gear phase so seconds velocity remains slowest at 12 and fastest at 6.
            </p>
          </div>

          {/* Finishes & Cover */}
          <div className="mh-block">
            <div className="mono-label">FINISHES & PROTECTIVE COVER</div>
            <div className="spec-row" style={{ marginTop: 6 }}>
              <span>Clock Variant</span>
              <div className="btn-group">
                {(
                  [
                    ['stealth', 'Matte Stealth'],
                    ['gold', 'Heritage Gold'],
                  ] as Array<[FinishVariant, string]>
                ).map(([v, lbl]) => (
                  <button
                    key={v}
                    type="button"
                    className={`mini-btn ${finishVariant === v ? 'active' : ''}`}
                    onClick={() => setFinishVariant(v)}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            </div>

            <div className="spec-row" style={{ marginTop: 6 }}>
              <span>Elliptical Gears</span>
              <select
                className="eng-select compact"
                value={ellipticalGearFinish}
                onChange={(e) => setEllipticalGearFinish(e.target.value as EllipticalGearFinish)}
              >
                <option value="brass">Brushed Brass (Viz)</option>
                <option value="champagne">Champagne Gold (Viz)</option>
                <option value="silver">Satin Silver (Viz)</option>
                <option value="graphite">Dark Graphite (Proto)</option>
                <option value="gunmetal">Gunmetal (Viz)</option>
                <option value="polymer">Ivory Polymer (Proto)</option>
              </select>
            </div>

            <div className="spec-row" style={{ marginTop: 6 }}>
              <span>Movement Bridge</span>
              <select
                className="eng-select compact"
                value={bridgeFinish}
                onChange={(e) => setBridgeFinish(e.target.value as BridgeFinish)}
              >
                <option value="silver">Polished Silver (Viz)</option>
                <option value="champagne">Champagne Gold (Viz)</option>
                <option value="gunmetal">Dark Gunmetal (Viz)</option>
              </select>
            </div>

            <label className="check-row" style={{ marginTop: 8 }}>
              <input
                type="checkbox"
                checked={showProtectiveCover}
                onChange={(e) => setShowProtectiveCover(e.target.checked)}
              />
              <Shield size={12} />
              <span>Protective Transparent Acrylic Front Cover</span>
            </label>
            <p className="muted-micro">
              Visualization metallic finishes (Brass / Silver / Gold) are distinct from FDM 3D-printed PLA+/PETG prototype gears.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
