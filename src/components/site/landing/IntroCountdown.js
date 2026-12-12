"use client";

import "@/app/intro.css";
import { Saira } from "next/font/google";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/Icons";
import { clamp } from "./RinkStage";

// First-visit intro on the home page: a ~3 s cinematic countdown (READY? → 3 → 2 → 1 → GO!) on a night rink,
// then the frame splits along the horizon and opens on the hero.
// - The timeline is pure CSS (app/intro.css), so it plays from the first paint; intro-engine.js (inlined by
//   app/page.js) switches it on, makes taps / Space jump to the next beat and Skip / Esc to the end, and ends it.
// - This component draws the scene. Once React runs it adds the extras: a handheld camera that drifts and follows
//   the pointer or finger, and sparks (plus a tiny vibration on phones) where you tap.

const NAME = "Online Skating School";

// Countdown face: a real black italic (Sora and Inter have none, so the browser faked the slant).
const countdownFont = Saira({ subsets: ["latin"], weight: "900", style: "italic", variable: "--font-intro", display: "swap" });

// Fixed-seed random numbers: the server and the browser must draw the very same scene.
function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), s | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rnd = seeded(20261212);
const pick = (list) => list[Math.floor(rnd() * list.length)];
const fix = (n, d = 1) => n.toFixed(d);

const STREAKS = Array.from({ length: 30 }, () => {
  const t = 0.8 + rnd() * 0.9;
  return {
    "--a": `${fix(-176 + rnd() * 172)}deg`,
    "--l": `${fix(6 + rnd() * 12)}vmax`,
    "--w": `${fix(1 + rnd() * 1.6)}px`,
    "--t": `${fix(t, 2)}s`,
    "--d": `${fix(-rnd() * t, 2)}s`,
    "--o": fix(0.35 + rnd() * 0.6, 2),
    "--c": pick(["#D4FF24", "#8EB4F7", "#5A8EF0", "#EEF4FF"]),
  };
});
// Kept to the sides so they never sit on the numbers.
const BOKEH = Array.from({ length: 9 }, (_, i) => ({
  "--x": `${fix(i % 2 ? 74 + rnd() * 22 : rnd() * 22)}%`,
  "--y": `${fix(10 + rnd() * 46)}%`,
  "--s": `${fix(4 + rnd() * 12)}vmin`,
  "--rgb": pick(["212,255,36", "90,142,240", "238,244,255"]),
  "--o": fix(0.14 + rnd() * 0.22, 2),
  "--t": `${fix(5 + rnd() * 5)}s`,
  "--d": `${fix(-rnd() * 5)}s`,
  "--dx": `${fix(-6 + rnd() * 12)}vmin`,
  "--dy": `${fix(-5 + rnd() * 10)}vmin`,
}));
// Floor rails, in a 200 x 100 box stretched over the floor: close together at the horizon, fanning out below.
const RAILS = Array.from({ length: 21 }, (_, i) => i - 10);
const TITLE = [...NAME.toUpperCase()].map((ch, i) => ({ ch, o: i - (NAME.length - 1) / 2 }));
// d: the beat it lands on (intro.css); speed: how fast the streaks and the floor run from then on.
const STEPS = [
  { key: "ready", text: "Ready?", className: "intro-ready", d: "var(--b0)", speed: "1.15" },
  { key: "3", text: "3", className: "intro-num is-3", d: "var(--b1)", speed: "1.5", echo: true },
  { key: "2", text: "2", className: "intro-num is-2", d: "var(--b2)", speed: "1.95", echo: true },
  { key: "1", text: "1", className: "intro-num is-1", d: "var(--b3)", speed: "2.5", echo: true },
  { key: "go", text: "GO!", className: "intro-go", d: "var(--b4)", speed: "3.4" },
];
const BEATS = ["var(--b0)", "var(--b1)", "var(--b2)", "var(--b3)", "var(--b4)", "var(--out)"];

// The countdown words. The floor's reflection is a second copy without the echoes, shine or speed changes.
function Steps({ mirror = false }) {
  return STEPS.map((s) => (
    <span key={s.key} className={`intro-step ${s.className}`} style={{ "--d": s.d }} data-speed={mirror ? undefined : s.speed}>
      {s.text}
      {!mirror && s.echo && <span className="intro-echo">{s.text}</span>}
      {!mirror && s.key === "go" && <i className="intro-shine" />}
    </span>
  ));
}

const SPARK_COLORS = ["#D4FF24", "#D4FF24", "#8EB4F7", "#EEF4FF"];
function sparks(layer, x, y) {
  const add = (className, keyframes, options) => {
    const el = document.createElement("i");
    el.className = className;
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    layer.append(el);
    const run = el.animate?.(keyframes, options);
    if (run) run.onfinish = () => el.remove(); else el.remove();
    return el;
  };
  add("intro-tap", [{ transform: "scale(.2)", opacity: 1 }, { transform: "scale(2.6)", opacity: 0 }], { duration: 620, easing: "cubic-bezier(.2,.7,.3,1)" });
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * 360 + Math.random() * 18;
    const far = 50 + Math.random() * 90;
    const el = add(
      "intro-spark",
      [{ transform: `rotate(${a}deg) translateX(6px)`, opacity: 1 }, { transform: `rotate(${a}deg) translateX(${far}px) scaleX(.15)`, opacity: 0 }],
      { duration: 480 + Math.random() * 260, easing: "cubic-bezier(.15,.7,.3,1)" },
    );
    el.style.background = SPARK_COLORS[i % SPARK_COLORS.length];
  }
}

// Handheld camera + tap sparks, while the countdown runs. Returns a stop function.
function liven(screen, layer) {
  let raf = 0, last = performance.now(), tx = 0, ty = 0, vx = 0, vy = 0, steering = false;
  const t0 = last;
  const frame = (now) => {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const s = (now - t0) / 1000;
    // Until the visitor steers, a slow sway, like a camera held by hand.
    const ax = steering ? tx : Math.sin(s * 1.3) * 0.24 + Math.sin(s * 3.1) * 0.04;
    const ay = steering ? ty : Math.sin(s * 0.9 + 1) * 0.16;
    const k = 1 - Math.exp(-dt * 6);
    vx += (ax - vx) * k;
    vy += (ay - vy) * k;
    screen.style.setProperty("--vx", vx.toFixed(3));
    screen.style.setProperty("--vy", vy.toFixed(3));
  };
  const aim = (e) => {
    steering = true;
    tx = clamp((e.clientX / window.innerWidth - 0.5) * 2, -1, 1);
    ty = clamp((e.clientY / window.innerHeight - 0.5) * 2, -1, 1);
  };
  const onMove = (e) => { if (e.pointerType === "mouse" || e.buttons) aim(e); };
  const onDown = (e) => {
    if (!e.isPrimary || e.button > 0) return;
    aim(e);
    if (e.target.closest?.("[data-intro-skip]")) return;
    sparks(layer, e.clientX, e.clientY); // the jump to the next beat is intro-engine.js's
    if (e.pointerType !== "mouse") navigator.vibrate?.(12);
  };
  const onUp = (e) => { if (e.pointerType !== "mouse") steering = false; }; // a finger lets go: back to the sway
  const onKey = (e) => {
    if ([" ", "Enter", "ArrowRight", "ArrowDown", "PageDown"].includes(e.key) && !e.target.closest?.("button, a")) {
      const stage = screen.querySelector(".intro-stage")?.getBoundingClientRect();
      if (stage) sparks(layer, stage.left, stage.top);
    }
  };
  screen.addEventListener("pointermove", onMove);
  screen.addEventListener("pointerdown", onDown);
  screen.addEventListener("pointerup", onUp);
  screen.addEventListener("pointercancel", onUp);
  window.addEventListener("keydown", onKey);
  raf = requestAnimationFrame(frame);
  return () => {
    cancelAnimationFrame(raf);
    screen.removeEventListener("pointermove", onMove);
    screen.removeEventListener("pointerdown", onDown);
    screen.removeEventListener("pointerup", onUp);
    screen.removeEventListener("pointercancel", onUp);
    window.removeEventListener("keydown", onKey);
  };
}

export default function IntroCountdown() {
  const screenRef = useRef(null);
  const fxRef = useRef(null);
  const [gone, setGone] = useState(false);

  useEffect(() => {
    const html = document.documentElement;
    if (!html.classList.contains("intro-on") && !html.classList.contains("intro-out")) {
      setGone(true); // not shown this visit, or already over before React ran
      return;
    }
    const finish = () => setGone(true);
    const stop = html.classList.contains("intro-on") ? liven(screenRef.current, fxRef.current) : () => {};
    window.addEventListener("oss:intro-end", stop);
    window.addEventListener("oss:intro-gone", finish);
    return () => {
      stop();
      window.removeEventListener("oss:intro-end", stop);
      window.removeEventListener("oss:intro-gone", finish);
    };
  }, []);

  if (gone) return null;
  return (
    <div ref={screenRef} className={`intro-screen ${countdownFont.variable}`} role="dialog" aria-modal="true" aria-label={`${NAME}: intro`}>
      <i className="intro-clock" aria-hidden="true" />

      <div className="intro-half intro-sky">
        <div className="intro-cam" aria-hidden="true">
          <div className="intro-sky-bg" />
          <div className="intro-streaks">{STREAKS.map((s, i) => <i key={i} style={s} />)}</div>
          <div className="intro-stage">
            {[1, 2, 3, 4].map((n) => <i key={n} className={`intro-wave${n >= 3 ? " is-lime" : ""}`} style={{ "--d": BEATS[n] }} />)}
            <Steps />
          </div>
          <div className="intro-bokeh">{BOKEH.map((b, i) => <i key={i} style={b} />)}</div>
        </div>
        {BEATS.slice(0, 5).map((d, n) => <i key={n} className={`intro-flare${n >= 3 ? " is-lime" : ""}`} style={{ "--d": d }} aria-hidden="true" />)}
        <p className="intro-title" aria-hidden="true">
          {TITLE.map(({ ch, o }, i) => (
            <i key={i} className={ch === " " ? "sp" : undefined} style={{ "--o": o, "--k": Math.abs(o) }}>{ch === " " ? " " : ch}</i>
          ))}
          <span className="intro-title-line" />
        </p>
        <div className="intro-bar intro-bar-top">
          <button type="button" className="intro-skip" data-intro-skip="">
            Skip <Icon.ChevronRight width={14} height={14} />
          </button>
        </div>
        <i className="intro-edge" aria-hidden="true" />
      </div>

      <div className="intro-half intro-ground">
        <div className="intro-cam" aria-hidden="true">
          <div className="intro-ground-bg" />
          <div className="intro-stage intro-mirror"><Steps mirror /></div>
          <div className="intro-mirror-fade" />
          <div className="intro-floor">
            <svg className="intro-rails" viewBox="0 0 200 100" preserveAspectRatio="none">
              <defs>
                <linearGradient id="introRail" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="100">
                  <stop offset="0" stopColor="#8EB4F7" stopOpacity="0" />
                  <stop offset="0.5" stopColor="#8EB4F7" stopOpacity="0.22" />
                  <stop offset="1" stopColor="#8EB4F7" stopOpacity="0.42" />
                </linearGradient>
                <linearGradient id="introLane" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="100">
                  <stop offset="0" stopColor="#D4FF24" stopOpacity="0" />
                  <stop offset="1" stopColor="#D4FF24" stopOpacity="0.5" />
                </linearGradient>
              </defs>
              {RAILS.map((k) => (
                <line key={k} className={Math.abs(k) === 1 ? "lane" : undefined} x1={100 + k * 2.4} y1="0" x2={100 + k * 24} y2="100" />
              ))}
            </svg>
            <div className="intro-cross">{Array.from({ length: 7 }, (_, k) => <i key={k} style={{ "--k": k }}><b /></i>)}</div>
          </div>
        </div>
        <i className="intro-horizon" aria-hidden="true" />
        <i className="intro-edge" aria-hidden="true" />
        <div className="intro-bar intro-bar-bottom">
          <div className="intro-prog" aria-hidden="true">
            {STEPS.map((s, n) => <i key={s.key}><b style={{ "--d": BEATS[n], "--len": `calc(${BEATS[n + 1]} - ${BEATS[n]})` }} /></i>)}
          </div>
          <p className="intro-hint">
            <Icon.Zap width={12} height={12} />
            <span className="intro-hint-touch">Tap to boost</span>
            <span className="intro-hint-mouse">Click or press Space to boost</span>
          </p>
        </div>
      </div>

      <div className="intro-flash" aria-hidden="true" />
      <div className="intro-vignette" aria-hidden="true" />
      <div className="intro-grain" aria-hidden="true" />
      <div ref={fxRef} className="intro-fx" aria-hidden="true" />
    </div>
  );
}
