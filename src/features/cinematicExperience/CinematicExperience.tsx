import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Grid, Lightformer } from '@react-three/drei';
import { ChevronDown, ArrowRight, SkipForward } from 'lucide-react';
import { ClockAssembly } from '../../scenes/ClockAssembly';
import {
  computeDialMarkers,
  degToRad,
  formatClockTime,
  transformAngleRad,
} from '../../simulation/clockMath';
import { useSimulationStore } from '../../stores/simulationStore';
import { useViewportStore } from '../../stores/viewportStore';
import { useSettingsStore } from '../../stores/settingsStore';

interface SceneSpec {
  id: string;
  tag: string;
  title: string;
  body: string;
  camPos: [number, number, number];
  camTarget: [number, number, number];
  dialOpacity: number;
  planeSpread: number;
  blueprint: boolean;
}

const SCENES: SceneSpec[] = [
  {
    id: 'scene-01',
    tag: 'SCENE 01 — PERCEPTION',
    title: 'A familiar measurement. An unfamiliar movement.',
    body: 'TIME DILATION compresses the upper half of the dial and expands the lower half. Every hand sweeps slowly past 12 o’clock and accelerates dramatically through 6 o’clock while still keeping exact standard time.',
    camPos: [0, 0, 520],
    camTarget: [0, 0, 45],
    dialOpacity: 1,
    planeSpread: 0,
    blueprint: false,
  },
  {
    id: 'scene-02',
    tag: 'SCENE 02 — DISTORTION',
    title: 'Linear 30° intervals mapped through focus-pivoted ellipses.',
    body: 'Every tick mark and serif numeral shifts according to θ = 2·atan2(k·sin(φ/2), cos(φ/2)) at baseline eccentricity e = 0.40, yielding a 5.4444× velocity contrast.',
    camPos: [-45, 10, 500],
    camTarget: [0, 0, 45],
    dialOpacity: 1,
    planeSpread: 0,
    blueprint: false,
  },
  {
    id: 'scene-03',
    tag: 'SCENE 03 — BENEATH THE SURFACE',
    title: 'Inside the matte charcoal face lies a triple mechanical transmission.',
    body: 'As the dial dissolves, the continuous physical gear train remains synchronized — driven by a single constant-speed NEMA 17 stepper motor.',
    camPos: [210, 65, 360],
    camTarget: [0, 0, 35],
    dialOpacity: 0.04,
    planeSpread: 0,
    blueprint: false,
  },
  {
    id: 'scene-04',
    tag: 'SCENE 04 — THE MECHANISM',
    title: 'One motor. GT2 belt. Twelve round reduction gears. Six elliptical gears.',
    body: 'Motion enters at 1 RPM CCW via a 1:1 GT2 timing belt to Shaft S, steps down 60:1 to Minute Shaft M and 12:1 further to Hour Shaft H, before reversing through three elliptical pairs.',
    camPos: [250, -90, 290],
    camTarget: [10, 5, 25],
    dialOpacity: 0.0,
    planeSpread: 0,
    blueprint: false,
  },
  {
    id: 'scene-05',
    tag: 'SCENE 05 — THREE INDEPENDENT RHYTHMS',
    title: 'Three concentric shafts, three independent velocity curves.',
    body: 'Separating the elliptical planes reveals how seconds (Z40–46), minutes (Z53–59), and hours (Z66–72) each experience their own 0.4286× to 2.3333× cycle.',
    camPos: [340, 110, 220],
    camTarget: [0, 0, 56],
    dialOpacity: 0.0,
    planeSpread: 1,
    blueprint: false,
  },
  {
    id: 'scene-06',
    tag: 'SCENE 06 — ENGINEERING PRECISION',
    title: 'Exact centre distances, coaxial sleeves, and 140 mm axial stack-up.',
    body: 'Six 40T m=1.5 elliptical gears share an exact shaft centre distance of 62.584 mm (2a), mounted on a 208×208×6 mm chamfered backplate with external 623ZZ, 686ZZ, and 6800ZZ bearings.',
    camPos: [180, 150, 380],
    camTarget: [0, 0, 35],
    dialOpacity: 0.12,
    planeSpread: 0.3,
    blueprint: true,
  },
  {
    id: 'scene-07',
    tag: 'SCENE 07 — ENTER THE LABORATORY',
    title: 'Every second is equal. Not every second feels equal.',
    body: 'Enter the interactive TD-01 engineering laboratory to inspect every component, adjust eccentricity, slice the 140 mm stack-up, and validate manufacturing tolerances.',
    camPos: [95, 35, 490],
    camTarget: [0, 0, 40],
    dialOpacity: 1,
    planeSpread: 0,
    blueprint: false,
  },
];

const CinematicRig: React.FC<{
  introProgress: number;
  scene: SceneSpec;
}> = ({ introProgress, scene }) => {
  const { camera } = useThree();
  const targetRef = useRef(new THREE.Vector3(0, 0, 40));
  const goalPos = useRef(new THREE.Vector3(0, 102, 165));

  useFrame((_, delta) => {
    if (introProgress < 1) {
      // Intro camera pulls smoothly from macro bezel/seconds hand close-up to hero shot
      const macro = new THREE.Vector3(18, 92, 158);
      const hero = new THREE.Vector3(0, 0, 520);
      const t = THREE.MathUtils.smoothstep(introProgress, 0.1, 1);
      goalPos.current.lerpVectors(macro, hero, t);
      const macroTarget = new THREE.Vector3(0, 68, 98);
      const heroTarget = new THREE.Vector3(0, 0, 45);
      targetRef.current.lerpVectors(macroTarget, heroTarget, t);
    } else {
      goalPos.current.set(...scene.camPos);
      targetRef.current.set(...scene.camTarget);
    }
    camera.position.lerp(goalPos.current, Math.min(1, delta * 3.5));
    camera.lookAt(targetRef.current);
  });

  return null;
};

/**
 * Interactive dial-warping SVG diagram for Scene 02 — Distortion.
 */
const DistortionComparisonDiagram: React.FC = () => {
  const [blend, setBlend] = useState(1);
  const markers = useMemo(() => computeDialMarkers(0.4), []);

  useEffect(() => {
    let raf = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      const s = ((now - t0) / 1000) % 6;
      // Smoothly oscillate 0 -> 1 -> 0 over 6 seconds
      const b = 0.5 - 0.5 * Math.cos((s / 6) * Math.PI * 2);
      setBlend(b);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div className="distortion-compare-card">
      <div className="mono-label">LINEAR 30° DIAL → DILATED DIAL (e = {(0.4 * blend).toFixed(2)})</div>
      <svg viewBox="-125 -125 250 250" className="distortion-svg">
        <circle cx={0} cy={0} r={108} fill="#0D1014" stroke="#24282E" strokeWidth="1" />
        {/* 60 ticks interpolating cleanly via governing equation */}
        {Array.from({ length: 60 }).map((_, i) => {
          const phi = degToRad(i * 6);
          const th = transformAngleRad(phi, 0.4 * blend);
          const r1 = i % 5 === 0 ? 94 : 100;
          const r2 = 105;
          return (
            <line
              key={i}
              x1={r1 * Math.sin(th)}
              y1={-r1 * Math.cos(th)}
              x2={r2 * Math.sin(th)}
              y2={-r2 * Math.cos(th)}
              stroke={i % 5 === 0 ? '#FF7020' : '#646A72'}
              strokeWidth={i % 5 === 0 ? 1.5 : 0.7}
            />
          );
        })}
        {markers.map((m) => {
          const phi = degToRad(m.normalAngleDeg);
          const th = transformAngleRad(phi, 0.4 * blend);
          const r = 79;
          return (
            <text
              key={m.marker}
              x={r * Math.sin(th)}
              y={-r * Math.cos(th) + 3.5}
              textAnchor="middle"
              fill="#E9E8E4"
              fontSize="10"
              fontFamily="Cormorant Garamond, serif"
              fontWeight="600"
            >
              {m.label}
            </text>
          );
        })}
      </svg>
    </div>
  );
};

export const CinematicExperience: React.FC = () => {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [introProgress, setIntroProgress] = useState(0);
  const [activeSceneIdx, setActiveSceneIdx] = useState(0);

  const uiSimSec = useSimulationStore((s) => s.uiSimulationSeconds);
  const setActiveSection = useViewportStore((s) => s.setActiveSection);
  const setCinematicTourOpen = useViewportStore((s) => s.setCinematicTourOpen);
  const setViewMode = useViewportStore((s) => s.setViewMode);
  const reducedMotion = useSettingsStore((s) => s.reducedMotion);

  // Intro line sweep -> camera pullback (approx 2.6s, immediate if reducedMotion)
  useEffect(() => {
    if (reducedMotion) {
      setIntroProgress(1);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const duration = 2600;
    const step = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      setIntroProgress(p);
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [reducedMotion]);

  const handleScroll = () => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const sectionH = el.clientHeight;
    const idx = Math.min(
      SCENES.length - 1,
      Math.max(0, Math.round(el.scrollTop / Math.max(1, sectionH)))
    );
    setActiveSceneIdx(idx);
  };

  const scrollToScene = (idx: number) => {
    const el = scrollContainerRef.current;
    if (!el) return;
    el.scrollTo({ top: idx * el.clientHeight, behavior: reducedMotion ? 'auto' : 'smooth' });
  };

  const activeScene = SCENES[activeSceneIdx];

  return (
    <div className="cinematic-shell">
      {/* Persistent Live 3D Stage */}
      <div className="cinematic-canvas-layer">
        <Canvas shadows dpr={[1, 1.75]} camera={{ position: [18, 92, 158], fov: 36, near: 2, far: 3000 }}>
          <color attach="background" args={[activeScene.blueprint ? '#09131F' : '#08090B']} />
          <ambientLight intensity={activeScene.blueprint ? 0.85 : 0.3} />
          <directionalLight position={[220, 260, 340]} intensity={1.7} castShadow />
          <directionalLight position={[-240, -120, 220]} intensity={0.65} color="#7198AE" />
          <pointLight position={[140, -140, -160]} intensity={0.7} color="#FF7020" distance={700} />
          <Environment resolution={256}>
            <Lightformer form="rect" intensity={2.2} position={[0, 280, 280]} scale={[360, 110, 1]} target={[0, 0, 0]} color="#F4F6F9" />
            <Lightformer form="rect" intensity={1.3} position={[-280, 60, 140]} scale={[140, 280, 1]} target={[0, 0, 0]} color="#7198AE" />
          </Environment>
          {activeScene.blueprint && (
            <Grid
              position={[0, 0, -45]}
              rotation={[Math.PI / 2, 0, 0]}
              args={[600, 600]}
              cellSize={10}
              cellColor="#1E3A54"
              sectionSize={50}
              sectionColor="#39688D"
            />
          )}
          <CinematicRig introProgress={introProgress} scene={activeScene} />
          <ClockAssembly
            cinematicDialOpacity={activeScene.dialOpacity}
            cinematicPlaneSpread={activeScene.planeSpread}
          />
        </Canvas>
      </div>

      {/* Intro Sweep Curtain (dissolves cleanly) */}
      {introProgress < 0.98 && (
        <div
          className="intro-curtain"
          style={{ opacity: Math.max(0, 1 - Math.max(0, introProgress - 0.35) / 0.63) }}
        >
          <div className="intro-meta">
            <div>HOROLOGICAL ENGINEERING PROJECT</div>
            <div>TD-01 / TRIPLE ELLIPTICAL TRANSMISSION</div>
          </div>
          <div
            className="intro-orange-line"
            style={{ transform: `scaleX(${Math.min(1, introProgress * 2.2)})` }}
          />
          <button
            type="button"
            className="skip-intro-btn"
            onClick={() => setIntroProgress(1)}
          >
            <SkipForward size={13} /> Skip Introduction
          </button>
        </div>
      )}

      {/* Top Live Telemetry Strip */}
      <div className="cinematic-hud-top">
        <div className="hud-status">
          <span className="status-dot live" />
          <span>MECHANICAL SIMULATION ACTIVE</span>
        </div>
        <div className="hud-clock">
          <span>LOCAL TIME {formatClockTime(uiSimSec, true)}</span>
          <span className="sep">|</span>
          <span>e = 0.40</span>
        </div>
        <button
          type="button"
          className="mini-btn accent"
          onClick={() => {
            setViewMode('cinematic');
            setCinematicTourOpen(false);
            setActiveSection('assembly');
          }}
        >
          Enter Assembly Lab
        </button>
      </div>

      {/* Scroll-Driven 7-Scene Narrative */}
      <div
        ref={scrollContainerRef}
        className="cinematic-scroll"
        onScroll={handleScroll}
      >
        {/* Hero Intro Overlay (Scene 01 anchor) */}
        {SCENES.map((sc, idx) => (
          <section key={sc.id} className="cinematic-section">
            <div className="cinematic-content">
              <div className="mono-label">{sc.tag}</div>

              {idx === 0 ? (
                <>
                  <h1 className="editorial-hero">
                    TIME
                    <br />
                    DILATION.
                  </h1>
                  <p className="editorial-sub">
                    Time is constant.
                    <br />
                    Its motion doesn’t have to be.
                  </p>
                  <p className="cinematic-copy">{sc.body}</p>
                  <div className="cinematic-stats">
                    <div><span>MIN SPEED</span><strong>0.4286×</strong></div>
                    <div><span>MAX SPEED</span><strong>2.3333×</strong></div>
                    <div><span>CONTRAST</span><strong>5.4444×</strong></div>
                  </div>
                  <div className="cinematic-cta-row">
                    <button
                      type="button"
                      className="eng-btn accent large"
                      onClick={() => {
                        setCinematicTourOpen(false);
                        setActiveSection('assembly');
                      }}
                    >
                      Enter Assembly Lab <ArrowRight size={15} />
                    </button>
                    <button
                      type="button"
                      className="eng-btn large"
                      onClick={() => scrollToScene(1)}
                    >
                      Explore the Mechanism <ChevronDown size={15} />
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <h2 className="editorial-scene-title">{sc.title}</h2>
                  <p className="cinematic-copy">{sc.body}</p>

                  {idx === 1 && <DistortionComparisonDiagram />}

                  {idx === 3 && (
                    <div className="callout-grid">
                      <div><span>MOTOR</span><strong>NEMA 17 · 1 RPM</strong></div>
                      <div><span>BELT DRIVE</span><strong>GT2 1:1 · 140 mm</strong></div>
                      <div><span>REDUCTION</span><strong>60:1 MIN · 12:1 HR</strong></div>
                      <div><span>ELLIPTICALS</span><strong>6 × 40T · m=1.5</strong></div>
                    </div>
                  )}

                  {idx === 5 && (
                    <div className="callout-grid">
                      <div><span>CENTRE DIST</span><strong>62.584 mm (2a)</strong></div>
                      <div><span>FOCAL OFFSET</span><strong>12.517 mm (c)</strong></div>
                      <div><span>BEARINGS</span><strong>623ZZ / 686ZZ / 6800ZZ</strong></div>
                      <div><span>AXIAL DEPTH</span><strong>140.0 mm nominal</strong></div>
                    </div>
                  )}

                  {idx === 6 && (
                    <div className="cinematic-cta-row">
                      <button
                        type="button"
                        className="eng-btn accent large"
                        onClick={() => {
                          setCinematicTourOpen(false);
                          setActiveSection('assembly');
                        }}
                      >
                        Enter Assembly Lab <ArrowRight size={15} />
                      </button>
                      <button
                        type="button"
                        className="eng-btn large"
                        onClick={() => {
                          setCinematicTourOpen(false);
                          setActiveSection('dynamics');
                        }}
                      >
                        Open Dynamics & Gear Lab
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          </section>
        ))}
      </div>

      {/* Scene Progress Dots */}
      <div className="scene-dots" aria-label="Story scenes">
        {SCENES.map((s, idx) => (
          <button
            key={s.id}
            type="button"
            className={`scene-dot ${activeSceneIdx === idx ? 'active' : ''}`}
            title={s.tag}
            onClick={() => scrollToScene(idx)}
          />
        ))}
      </div>
    </div>
  );
};
