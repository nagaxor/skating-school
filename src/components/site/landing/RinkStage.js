"use client";

import { useEffect, useRef, useState } from "react";
import { SkaterScene } from "./Skater";

// Crops the rig's viewBox tight around the figure so it can be drawn very large.
export const FIGURE_VIEWBOX = "84 30 72 92";
// Where the wheels sit inside that crop, as a fraction of its size.
export const FIGURE_WHEELS = { x: 0.45, y: 0.94 };
const FIGURE_CHEST = { x: 0.52, y: 0.36 };

// Phones and tablets (the stacked hero, below Tailwind's lg; keep in step with .hero-figure in landing.css): the
// skater doesn't stay parked at the right edge. After the intro it rolls out on the right, then keeps coming back
// in from the left and gliding across the rink, in a loop.
const RIDE_QUERY = "(max-width: 1023px)";
const RIDE_PASS_MS = 10000; // one pass, from just off the left edge to just off the right edge
const RIDE_GAP_MS = 900; // time off-screen before coming back in
const RIDE_PUSH_MS = 700; // pushing off from the parked spot up to cruising speed
const JUMP_MS = 1150;

export const reducedMotion = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
export const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

// The rink behind the landing hero: one canvas and one animation loop draw the streaks, the rink
// floor, the light ribbons and the sparks, and also fly the skater through its
// backflips (and, on phones and tablets, ride it across the rink). The loop only runs while it is on screen. `instant` makes the first
// jump come sooner; `onLand` fires each time the skater touches down.
export function RinkStage({ contentRef, instant = false, jumpEvery = 5200, onLand, showHint = true }) {
  const canvasRef = useRef(null);
  const figureRef = useRef(null);
  const innerRef = useRef(null);
  const trickRef = useRef(() => {});
  const onLandRef = useRef(onLand);
  onLandRef.current = onLand;
  const [hint, setHint] = useState(showHint);
  // Home page, first visit: the intro covers the hero and pauses its CSS entrance (intro.css), so the loop and its
  // clock wait for the intro to open ("oss:intro-end", intro-engine.js) and then start in step with that entrance.
  const [introOpened, setIntroOpened] = useState(0);

  useEffect(() => {
    if (document.documentElement.classList.contains("intro-on")) {
      const open = () => setIntroOpened((n) => n + 1);
      window.addEventListener("oss:intro-end", open);
      return () => window.removeEventListener("oss:intro-end", open);
    }
    const canvas = canvasRef.current;
    const figure = figureRef.current;
    const inner = innerRef.current;
    const hero = canvas.parentElement;
    const ctx = canvas.getContext("2d");
    const still = reducedMotion();
    const startAt = performance.now();

    let w = 0, h = 0, floorY = 0, horizonY = 0;
    let wheels = { x: 0, y: 0 }, chest = { x: 0, y: 0 };
    let streaks = [];
    const sparks = [];
    const rings = [];
    let maxSparks = 200;
    let raf = 0, visible = true, last = performance.now();
    let boost = 0, floorShift = 0;
    let jumpAt = 0, nextAutoJump = startAt + (instant ? 1400 : 6000); // after the 3.6 s intro flip
    const introEnd = startAt + (instant || still ? 0 : 3500);
    // Riding across the rink (RIDE_QUERY): `ride` is the whole figure's x offset from its parked spot.
    const rideMq = window.matchMedia?.(RIDE_QUERY);
    const rideStart = startAt + (instant || still ? 0 : 3700); // once the intro flip has rolled to the parked spot
    let ride = 0, rideV = 0, rideGapUntil = 0;
    let figX = 0, figW = 0, rideFrom = 0, rideTo = 0, rideSpeed = 0;

    // Body pose for tricks (CSS [data-pose] on .hero-figure): the stride stops in the air.
    let pose = "";
    const setPose = (p) => {
      if (p === pose) return;
      pose = p;
      if (p) figure.dataset.pose = p; else delete figure.dataset.pose;
    };
    // Intro flip (CSS @keyframes skaterIn): poses follow that animation's own clock, which starts when the
    // page is painted (before this effect runs), so they can't drift: wind-up, tuck, open up for the landing.
    const enter = figure.querySelector(".hero-figure-enter");
    const introAnim = still || instant ? null : enter?.getAnimations?.()[0];
    // Where the chest really is while the intro animation moves the figure (offset* ignore transforms), so the
    // ribbons trail behind the skater as it rolls in instead of waiting at its final spot.
    const introChest = () => {
      if (!introAnim || introAnim.playState !== "running") return chest;
      const t = getComputedStyle(enter).transform;
      if (!t || t === "none") return chest;
      const m = new DOMMatrix(t);
      const fw = figure.offsetWidth, fh = figure.offsetHeight;
      const ox = figure.offsetLeft + fw * 0.5, oy = figure.offsetTop + fh * 0.55; // transform-origin 50% 55%
      const dx = chest.x - ox, dy = chest.y - oy;
      return { x: ox + m.a * dx + m.c * dy + m.e, y: oy + m.b * dx + m.d * dy + m.f };
    };
    const introPose = () => {
      if (!introAnim || introAnim.playState !== "running") return null;
      const ms = Number(introAnim.currentTime) || 0; // includes the 0.1 s delay
      return ms < 900 ? "" : ms < 1180 ? "crouch" : ms < 2800 ? "air" : ms < 3080 ? "land" : ""; // stride resumes right after the knees absorb
    };
    let lastScroll = window.scrollY;
    let px = 0, py = 0, tx = 0, ty = 0; // cursor parallax, smoothed

    // Lime and cobalt first: sparks pick from the first two.
    const COLORS = ["#D4FF24", "#5A8EF0", "#8EB4F7", "#2F6BE0", "#FFFFFF"];

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, window.innerWidth < 768 ? 1.25 : 1.5);
      w = hero.clientWidth;
      h = hero.clientHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      // offset* ignore transforms, so these stay put during entrances and jumps.
      const fw = figure.offsetWidth, fh = figure.offsetHeight;
      wheels = { x: figure.offsetLeft + fw * FIGURE_WHEELS.x, y: figure.offsetTop + fh * FIGURE_WHEELS.y };
      chest = { x: figure.offsetLeft + fw * FIGURE_CHEST.x, y: figure.offsetTop + fh * FIGURE_CHEST.y };
      figX = figure.offsetLeft;
      figW = fw;
      rideFrom = -(figX + fw) - 24; // just off the left edge
      rideTo = w - figX + 24; // just off the right edge
      rideSpeed = (rideTo - rideFrom) / RIDE_PASS_MS; // px per ms
      ride = clamp(ride, rideFrom, rideTo);
      floorY = wheels.y;
      horizonY = floorY - h * 0.05;
      maxSparks = w < 768 ? 90 : 220;
      const count = w < 768 ? 46 : 110;
      streaks = Array.from({ length: count }, () => ({
        x: Math.random() * w,
        y: Math.random() * horizonY,
        z: 0.15 + Math.random() ** 2 * 0.85,
        c: COLORS[Math.floor(Math.random() * COLORS.length)],
      }));
    };

    const burst = (x, y, count, power) => {
      for (let i = 0; i < count && sparks.length < maxSparks; i++) {
        const a = Math.random() * Math.PI;
        const s = power * (0.3 + Math.random());
        sparks.push({ x, y, vx: Math.cos(a) * s, vy: -Math.sin(a) * s, life: 1, c: COLORS[Math.floor(Math.random() * 2)] });
      }
    };

    const drawFloor = (now) => {
      const vp = w * 0.5 + px * 40;
      const glow = ctx.createLinearGradient(0, horizonY, 0, h);
      glow.addColorStop(0, "rgba(21,88,201,0.26)");
      glow.addColorStop(0.5, "rgba(212,255,36,0.05)");
      glow.addColorStop(1, "rgba(3,4,7,0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, horizonY, w, h - horizonY);

      ctx.lineWidth = 1;
      ctx.strokeStyle = "rgba(142,180,247,0.2)";
      ctx.beginPath();
      const gap = Math.max(w / 9, 90);
      const offset = (floorShift % gap) / gap;
      for (let i = -14; i <= 14; i++) {
        const k = i - offset;
        ctx.moveTo(vp + k * gap * 0.22, horizonY);
        ctx.lineTo(vp + k * gap * 2.4, h);
      }
      for (let i = 1; i <= 6; i++) {
        const y = horizonY + (h - horizonY) * (i / 6) ** 2;
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
      }
      ctx.stroke();

      // Neon horizon that breathes with the speed
      const line = ctx.createLinearGradient(0, 0, w, 0);
      line.addColorStop(0, "rgba(212,255,36,0)");
      line.addColorStop(0.35, "#D4FF24");
      line.addColorStop(0.75, "#2F6BE0");
      line.addColorStop(1, "rgba(47,107,224,0)");
      ctx.strokeStyle = line;
      ctx.globalAlpha = 0.16 + boost * 0.12 + Math.sin(now / 500) * 0.03;
      ctx.lineWidth = 12;
      ctx.beginPath(); ctx.moveTo(0, floorY); ctx.lineTo(w, floorY); ctx.stroke();
      ctx.globalAlpha = 0.9;
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(0, floorY); ctx.lineTo(w, floorY); ctx.stroke();
      ctx.globalAlpha = 1;
    };

    const drawStreaks = (dt, speed) => {
      ctx.lineCap = "round";
      for (const s of streaks) {
        s.x -= s.z * speed * dt * 1100;
        const len = 8 + s.z * speed * 90;
        if (s.x + len < 0) {
          s.x = w + Math.random() * 120;
          s.y = Math.random() * horizonY;
        }
        ctx.strokeStyle = s.c;
        ctx.globalAlpha = s.z * 0.55;
        ctx.lineWidth = 0.6 + s.z * 1.8;
        ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x + len, s.y); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    };

    // Ribbons of light streaming from the skater's chest, following it through jumps.
    const drawRibbons = (now, from, liftY, speed, fade) => {
      if (fade <= 0) return;
      const ribbons = [
        { color: "212,255,36", amp: 16, width: 7, dy: 0 },
        { color: "47,107,224", amp: 24, width: 4, dy: 18 },
        { color: "142,180,247", amp: 12, width: 3, dy: -16 },
      ];
      const x0 = from.x;
      for (const r of ribbons) {
        const grad = ctx.createLinearGradient(x0, 0, 0, 0);
        grad.addColorStop(0, `rgba(${r.color},${0.75 * fade})`);
        grad.addColorStop(1, `rgba(${r.color},0)`);
        ctx.strokeStyle = grad;
        ctx.lineWidth = r.width;
        ctx.beginPath();
        for (let x = x0; x > -20; x -= 22) {
          const d = x0 - x;
          // The tail lags: it sags back toward the floor line while the skater is in the air.
          const lag = liftY * Math.exp(-d / 180);
          const y = from.y + r.dy + lag + Math.sin(d / 70 - now / 170 * speed) * r.amp * Math.min(1, d / 120);
          if (x === x0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    };

    const drawSparks = (dt) => {
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.life -= dt * 1.5;
        if (s.life <= 0) { sparks.splice(i, 1); continue; }
        s.vy += 900 * dt;
        s.vx -= 500 * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        if (s.y > floorY && s.vy > 0) { s.y = floorY; s.vy *= -0.45; }
        ctx.strokeStyle = s.c;
        ctx.globalAlpha = s.life;
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x - s.vx * 0.022, s.y - s.vy * 0.022); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    };

    const drawRings = (dt) => {
      for (let i = rings.length - 1; i >= 0; i--) {
        const r = rings[i];
        r.t += dt * 1.8;
        if (r.t >= 1) { rings.splice(i, 1); continue; }
        ctx.strokeStyle = "#D4FF24";
        ctx.globalAlpha = (1 - r.t) * 0.9;
        ctx.lineWidth = 3 * (1 - r.t) + 0.5;
        ctx.beginPath();
        ctx.ellipse(r.x, floorY, 30 + r.t * w * 0.34, 4 + r.t * h * 0.045, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    };

    const updateRide = (now, dt) => {
      if (!rideMq?.matches) {
        if (ride || rideGapUntil) { ride = 0; rideV = 0; rideGapUntil = 0; figure.style.transform = ""; }
        return;
      }
      if (now < rideStart) return;
      if (rideGapUntil) {
        if (now < rideGapUntil) return;
        rideGapUntil = 0;
        ride = rideFrom; // back in from the left, already gliding
        rideV = rideSpeed;
      }
      rideV = Math.min(rideSpeed, rideV + (rideSpeed * dt * 1000) / RIDE_PUSH_MS);
      ride += rideV * dt * 1000;
      if (ride >= rideTo) { ride = rideTo; rideGapUntil = now + RIDE_GAP_MS; }
      figure.style.transform = `translate3d(${ride}px, 0, 0)`;
    };
    // Auto backflips only start where the whole flip stays on screen (always, when parked).
    const roomToFlip = () => {
      if (!rideMq?.matches) return true;
      const left = figX + ride;
      return !rideGapUntil && left >= w * 0.02 && left + figW + rideSpeed * JUMP_MS <= w * 0.98;
    };

    const land = () => {
      boost = 1;
      onLandRef.current?.();
      rings.push({ x: wheels.x + ride, t: 0 });
      burst(wheels.x + ride, floorY, 60, 620);
      contentRef?.current?.animate?.(
        [{ transform: "translateY(0)" }, { transform: "translateY(7px)" }, { transform: "translateY(-4px)" }, { transform: "translateY(2px)" }, { transform: "translateY(0)" }],
        { duration: 340, easing: "ease-out" },
      );
    };

    const frame = (now) => {
      raf = visible ? requestAnimationFrame(frame) : 0;
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;

      const scrollY = window.scrollY;
      boost = clamp(boost * (1 - dt * 1.6) + Math.abs(scrollY - lastScroll) * 0.002, 0, 2.2);
      lastScroll = scrollY;
      const speed = 1 + boost * 1.6;
      floorShift += speed * dt * 1000;

      px += (tx - px) * Math.min(1, dt * 5);
      py += (ty - py) * Math.min(1, dt * 5);

      updateRide(now, dt);
      const ip = introPose();
      if (ip !== null) setPose(ip);
      else if (!jumpAt && pose && now > introEnd) setPose("");
      if (!jumpAt && now > nextAutoJump && roomToFlip()) jumpAt = now;
      let lift = 0, spin = 0;
      if (jumpAt) {
        const t = (now - jumpAt) / JUMP_MS;
        if (t >= 1) {
          jumpAt = 0;
          nextAutoJump = now + jumpEvery;
          setPose("");
          land();
        } else {
          setPose(t < 0.06 ? "crouch" : t < 0.8 ? "air" : "land");
          lift = -Math.sin(Math.PI * t) * h * 0.34;
          spin = -360 * easeInOut(clamp((t - 0.08) / 0.84, 0, 1));
        }
      }
      inner.style.transform = `translate3d(${px * -22}px, ${py * -10 + lift}px, 0) rotate(${spin}deg)`;

      ctx.clearRect(0, 0, w, h);
      ctx.globalCompositeOperation = "lighter";
      drawStreaks(dt, speed);
      ctx.globalCompositeOperation = "source-over";
      drawFloor(now);
      ctx.globalCompositeOperation = "lighter";
      // The ribbons follow the riding skater and fade out once it has rolled off the right edge.
      const c = introChest();
      const from = { x: c.x + ride, y: c.y };
      const offRight = figW ? clamp(1 - (from.x - w) / (figW * 0.45), 0, 1) : 1;
      drawRibbons(now, from, lift, speed, clamp((now - startAt) / 500, 0, 1) * offRight);
      const wx = wheels.x + ride;
      // no wheel sparks while the intro skater is elsewhere or the rider is off screen
      if (!lift && now > Math.max(startAt + 400, introEnd) && wx > -40 && wx < w + 40) {
        const rate = Math.ceil(speed * 1.2);
        for (let i = 0; i < rate && sparks.length < maxSparks; i++) {
          if (Math.random() < 0.5) {
            sparks.push({
              x: wx + (Math.random() - 0.5) * 60,
              y: floorY,
              vx: -80 - Math.random() * 280 * speed,
              vy: -40 - Math.random() * 190,
              life: 0.5 + Math.random() * 0.5,
              c: COLORS[Math.floor(Math.random() * 2)],
            });
          }
        }
      }
      drawSparks(dt);
      drawRings(dt);
      ctx.globalCompositeOperation = "source-over";
    };

    trickRef.current = () => {
      setHint(false);
      if (still || jumpAt) return;
      jumpAt = performance.now();
      burst(wheels.x + ride, floorY, 30, 420);
    };

    const onMove = (e) => {
      if (e.pointerType !== "mouse") return;
      const r = hero.getBoundingClientRect();
      tx = ((e.clientX - r.left) / r.width - 0.5) * 2;
      ty = ((e.clientY - r.top) / r.height - 0.5) * 2;
      if (sparks.length < maxSparks) {
        sparks.push({ x: e.clientX - r.left, y: e.clientY - r.top, vx: (Math.random() - 0.7) * 160, vy: -Math.random() * 120, life: 0.7, c: COLORS[Math.floor(Math.random() * 2)] });
      }
    };

    let resizeObs;
    if (still) {
      // One calm frame: the scene without the movement.
      const paint = () => { resize(); drawFloor(0); drawStreaks(0, 1); };
      paint();
      if (typeof ResizeObserver !== "undefined") { resizeObs = new ResizeObserver(paint); resizeObs.observe(hero); }
      return () => resizeObs?.disconnect();
    }

    resize();
    if (typeof ResizeObserver !== "undefined") { resizeObs = new ResizeObserver(resize); resizeObs.observe(hero); }

    const start = () => {
      if (raf || !visible || document.hidden) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };
    const io = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; start(); });
    io.observe(hero);
    const onVisibility = () => {
      if (document.hidden) { cancelAnimationFrame(raf); raf = 0; } else start();
    };
    document.addEventListener("visibilitychange", onVisibility);
    hero.addEventListener("pointermove", onMove, { passive: true });
    start();

    return () => {
      cancelAnimationFrame(raf);
      delete figure.dataset.pose;
      figure.style.transform = "";
      io.disconnect();
      resizeObs?.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      hero.removeEventListener("pointermove", onMove);
    };
  }, [contentRef, instant, jumpEvery, introOpened]);

  return (
    <>
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full pointer-events-none" aria-hidden="true" />
      <div ref={figureRef} className="hero-figure">
        <div className="hero-figure-enter">
          <div ref={innerRef} className="hero-figure-inner">
            <div className="hero-figure-glow" />
            <button type="button" onClick={() => trickRef.current()} aria-label="Make the skater do a backflip" className="hero-figure-btn">
              <SkaterScene travel viewBox={FIGURE_VIEWBOX} className="w-full h-full hero-rig" />
            </button>
          </div>
          {hint && <span className="hero-hint" aria-hidden="true">Tap for a backflip</span>}
        </div>
      </div>
    </>
  );
}
