import React, { useMemo, useState } from 'react';
import {
  degToRad,
  instantaneousSpeedRatio,
  radToDeg,
  transformAngleRad,
} from '../../simulation/clockMath';
import { computeEllipticalGearParams, focalPitchRadius } from '../../simulation/ellipseMath';
import { useSimulationStore } from '../../stores/simulationStore';

type ChartId =
  | 'velocity'
  | 'displacement'
  | 'second60'
  | 'advantage'
  | 'radii'
  | 'comparison';

const CHART_TABS: Array<{ id: ChartId; label: string; title: string }> = [
  { id: 'velocity', label: 'ω Ratio', title: 'Instantaneous Speed Ratio vs Normal Angle φ' },
  { id: 'displacement', label: 'θ(φ)', title: 'Dilated Angle θ vs Normal Angle φ' },
  { id: 'second60', label: '60s Sweep', title: 'Seconds Hand Speed Ratio over 60 s' },
  { id: 'advantage', label: 'Mech Adv', title: 'Theoretical Mechanical Advantage (1/ratio) vs φ' },
  { id: 'radii', label: 'Pitch Radii', title: 'Input & Output Focal Pitch Radii (r_in + r_out = 2a)' },
  { id: 'comparison', label: 'Δ Time', title: 'Normal vs Dilated Apparent Minute Position' },
];

export const TelemetryCharts: React.FC = () => {
  const [activeChart, setActiveChart] = useState<ChartId>('velocity');
  const eccentricity = useSimulationStore((s) => s.eccentricity);
  const uiSimSec = useSimulationStore((s) => s.uiSimulationSeconds);

  const gearParams = useMemo(
    () => computeEllipticalGearParams({ eccentricity, toothCount: 40, moduleMm: 1.5 }),
    [eccentricity]
  );

  // Sample 91 points (every 4 degrees) cleanly memoized by eccentricity
  const samples = useMemo(() => {
    const arr = [];
    for (let deg = 0; deg <= 360; deg += 4) {
      const phi = degToRad(deg);
      const theta = transformAngleRad(phi, eccentricity);
      const ratio = instantaneousSpeedRatio(phi, eccentricity);
      const rIn = focalPitchRadius(-phi, gearParams.majorSemiAxisMm, eccentricity);
      const rOut = focalPitchRadius(Math.PI + theta, gearParams.majorSemiAxisMm, eccentricity);
      arr.push({
        deg,
        sec: (deg / 360) * 60,
        phiDeg: deg,
        thetaDeg: radToDeg(theta),
        ratio,
        mechAdv: 1 / ratio,
        rIn,
        rOut,
      });
    }
    return arr;
  }, [eccentricity, gearParams.majorSemiAxisMm]);

  // Live second-hand normal angle for vertical cursor
  const secMod = ((uiSimSec % 60) + 60) % 60;
  const cursorDeg = (secMod / 60) * 360;

  const W = 280;
  const H = 132;
  const padL = 32;
  const padR = 10;
  const padT = 12;
  const padB = 22;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  let yMin = 0;
  let yMax = 2.6;
  let yUnit = '×';
  let getY1 = (d: (typeof samples)[number]) => d.ratio;
  let getY2: ((d: (typeof samples)[number]) => number) | null = null;
  let label1 = 'ω_out / ω_in';
  let label2 = '';

  if (activeChart === 'displacement' || activeChart === 'comparison') {
    yMin = 0;
    yMax = 360;
    yUnit = '°';
    getY1 = (d) => d.thetaDeg;
    getY2 = (d) => d.phiDeg;
    label1 = 'Dilated θ';
    label2 = 'Linear φ';
  } else if (activeChart === 'advantage') {
    yMin = 0;
    yMax = 2.6;
    yUnit = '×';
    getY1 = (d) => d.mechAdv;
    label1 = 'τ_out / τ_in (calc)';
  } else if (activeChart === 'radii') {
    yMin = 15;
    yMax = 50;
    yUnit = 'mm';
    getY1 = (d) => d.rIn;
    getY2 = (d) => d.rOut;
    label1 = 'r_in(φ)';
    label2 = 'r_out(θ)';
  }

  const mapX = (deg: number) => padL + (deg / 360) * plotW;
  const mapY = (v: number) => padT + plotH - ((v - yMin) / (yMax - yMin || 1)) * plotH;

  const path1 = samples
    .map((d, i) => `${i === 0 ? 'M' : 'L'}${mapX(d.deg).toFixed(1)},${mapY(getY1(d)).toFixed(1)}`)
    .join(' ');
  const path2 = getY2
    ? samples
        .map((d, i) => `${i === 0 ? 'M' : 'L'}${mapX(d.deg).toFixed(1)},${mapY(getY2!(d)).toFixed(1)}`)
        .join(' ')
    : '';

  const cursorX = mapX(cursorDeg);

  return (
    <div className="telemetry-charts">
      <div className="chart-tabs">
        {CHART_TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            className={`chart-tab ${activeChart === t.id ? 'active' : ''}`}
            onClick={() => setActiveChart(t.id)}
            title={t.title}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="chart-caption">
        <span>{CHART_TABS.find((t) => t.id === activeChart)?.title}</span>
        <span className="mono-tag">THEORETICAL</span>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} className="eng-chart-svg">
        {/* Grid lines */}
        {[0, 0.25, 0.5, 0.75, 1].map((f) => {
          const y = padT + f * plotH;
          const val = yMax - f * (yMax - yMin);
          return (
            <g key={f}>
              <line x1={padL} y1={y} x2={W - padR} y2={y} stroke="#24282E" strokeWidth="0.7" />
              <text x={padL - 4} y={y + 3} textAnchor="end" fill="#646A72" fontSize="8" fontFamily="JetBrains Mono">
                {val.toFixed(yMax > 20 ? 0 : 1)}
              </text>
            </g>
          );
        })}

        {[0, 90, 180, 270, 360].map((deg) => {
          const x = mapX(deg);
          const lbl =
            activeChart === 'second60'
              ? `${Math.round((deg / 360) * 60)}s`
              : `${deg}°`;
          return (
            <g key={deg}>
              <line x1={x} y1={padT} x2={x} y2={padT + plotH} stroke="#1B1E24" strokeWidth="0.7" />
              <text x={x} y={H - 6} textAnchor="middle" fill="#646A72" fontSize="8" fontFamily="JetBrains Mono">
                {lbl}
              </text>
            </g>
          );
        })}

        {path2 && (
          <path d={path2} fill="none" stroke="#7198AE" strokeWidth="1.2" strokeDasharray="3 2" />
        )}
        <path d={path1} fill="none" stroke="#FF7020" strokeWidth="1.6" />

        {/* Live seconds cursor */}
        <line
          x1={cursorX}
          y1={padT}
          x2={cursorX}
          y2={padT + plotH}
          stroke="#E9E8E4"
          strokeWidth="1"
          strokeOpacity="0.75"
        />
        <circle cx={cursorX} cy={padT + 3} r="2.2" fill="#FF7020" />
      </svg>

      <div className="chart-legend">
        <span>
          <i className="legend-dot orange" /> {label1} ({yUnit})
        </span>
        {label2 && (
          <span>
            <i className="legend-dot blue" /> {label2}
          </span>
        )}
        <span className="mono-dim">Cursor: {cursorDeg.toFixed(1)}°</span>
      </div>
    </div>
  );
};
