"use client";

import { useEffect, useRef } from "react";
import { SkaterScene } from "./Skater";
import "@/app/landing.css";

// sessionStorage key: the navbar's ScrollRider stores its on-screen box here when a Sign in link is
// clicked, so the login page can start this skater exactly where that one was.
export const RIDER_HANDOFF_KEY = "oss-rider";

// The rig's standing view with the same left, top and height as FIGURE_VIEWBOX (so the navbar rider's
// box maps onto it exactly).
const VIEWBOX = "84 30 110 92";
const FEET = { x: 0.295, y: 0.94 }; // the wheels' floor contact, as fractions of the box

const easeOut = (t) => 1 - (1 - t) ** 3;

// Login showcase: the skater skates in (from the navbar rider's spot when the visitor came through
// Sign in, else from the panel's left edge), growing as it comes nearer, spins round once and lands in a
// power slide (skid spray off the front wheels), then keeps cruising on the spot facing the form: the stride loop
// resumes and .ls-cruise sways it gently along the rink. The figure is Skater.js; poses are CSS (.ls-figure in landing.css), this only moves it.
export function LoginSkater() {
  const boxRef = useRef(null);
  const moveRef = useRef(null);
  const turnRef = useRef(null);
  const cruiseRef = useRef(null);
  const figRef = useRef(null);
  const skidRef = useRef(null);
  const spinRef = useRef(null);

  useEffect(() => {
    const box = boxRef.current, move = moveRef.current, turn = turnRef.current, cruise = cruiseRef.current, fig = figRef.current, skid = skidRef.current, spin = spinRef.current;
    // The handoff stays stored until the skater has arrived (React's dev mode runs this effect twice,
    // so reading must not use it up); the freshness check keeps a stale one from being replayed.
    let hand = null;
    try { hand = JSON.parse(sessionStorage.getItem(RIDER_HANDOFF_KEY) || "null"); } catch {}
    const forget = () => { try { sessionStorage.removeItem(RIDER_HANDOFF_KEY); } catch {} };
    const b = box.getBoundingClientRect();
    const reveal = () => move.removeAttribute("data-hidden");
    if (!b.width || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      forget(); // narrow screens hide the showcase panel; reduced motion just shows it mid-stride
      reveal();
      return;
    }

    const W = b.width, H = b.height;
    const end = { x: b.left + FEET.x * W, y: b.top + FEET.y * H };
    const fresh = hand && Date.now() - hand.t < 6000 && Number.isFinite(hand.x) && Number.isFinite(hand.y) && hand.h > 0 && hand.h < H * 0.9;
    const s0 = fresh ? hand.h / H : 1;
    const start = fresh
      ? { x: hand.x + FEET.x * W * s0, y: hand.y + FEET.y * H * s0 }
      : { x: (box.offsetParent?.getBoundingClientRect().left ?? 0) - 0.35 * W, y: end.y };
    const dx = end.x - start.x, dy = end.y - start.y, len = Math.hypot(dx, dy) || 1;
    // From the navbar it comes nearer across the rink (size eases with distance, the path arcs gently
    // upward); without a handoff it simply rolls in from the left at full size.
    const bow = fresh ? 0.05 * len : 0;
    const up = -dx / len > 0 ? -1 : 1;
    const nx = (dy / len) * up, ny = (-dx / len) * up;
    const dur = fresh ? 1900 : 1400;
    if (dx < 0) turn.classList.add("is-left"); // coming from the right: faces left until it turns to the form

    const place = (p) => {
      const e = easeOut(p);
      const s = fresh ? 1 / (1 / s0 + (1 - 1 / s0) * e) : 1;
      const k = fresh ? 0.5 * e + 0.5 * (s - s0) / (1 - s0) : e;
      const arc = bow * Math.sin(Math.PI * k);
      const fx = start.x + dx * k + nx * arc, fy = start.y + dy * k + ny * arc;
      move.style.transform = `translate3d(${fx - FEET.x * W * s - b.left}px, ${fy - FEET.y * H * s - b.top}px, 0) scale(${s})`;
    };
    let raf = 0;
    const t0 = performance.now();
    const frame = (now) => {
      const p = Math.min(1, (now - t0) / dur);
      place(p);
      if (p < 1) raf = requestAnimationFrame(frame);
    };
    place(0);
    reveal();
    raf = requestAnimationFrame(frame);

    const spinAt = dur * (fresh ? 0.5 : 0.36);
    const timers = [
      setTimeout(() => { fig.dataset.pose = "glide"; }, dur * (fresh ? 0.4 : 0.25)), // stops pushing
      setTimeout(() => { fig.dataset.pose = "spin"; spin.classList.add("is-on"); }, spinAt), // spins round once...
      setTimeout(() => { fig.dataset.pose = "slide"; skid.classList.add("is-on"); }, spinAt + 520), // ...and lands in a power slide
      setTimeout(() => skid.classList.remove("is-on"), dur + 150),
      setTimeout(() => { turn.classList.remove("is-left"); forget(); }, dur + 650), // faces the form
      setTimeout(() => { delete fig.dataset.pose; cruise.classList.add("is-on"); }, dur + 900), // and skates on
    ];
    return () => {
      cancelAnimationFrame(raf);
      timers.forEach(clearTimeout);
      move.setAttribute("data-hidden", "");
      move.style.transform = "";
      turn.classList.remove("is-left");
      cruise.classList.remove("is-on");
      skid.classList.remove("is-on");
      spin.classList.remove("is-on");
      delete fig.dataset.pose;
    };
  }, []);

  return (
    <div ref={boxRef} className="ls-box" aria-hidden="true">
      <div ref={moveRef} className="ls-move" data-hidden="">
        <div ref={cruiseRef} className="ls-cruise">
          <div ref={turnRef} className="ls-turn">
            <div ref={spinRef} className="ls-spin">
              <div ref={figRef} className="ls-figure">
                <SkaterScene travel viewBox={VIEWBOX} className="w-full h-full hero-rig" />
              </div>
              {/* swoosh rings round chest, knees and skates while spinning (centred on the hips) */}
              <svg className="ls-swirl" viewBox="0 0 100 100" preserveAspectRatio="none">
                <ellipse cx="36.4" cy="38" rx="20" ry="3.5" pathLength="100" />
                <ellipse cx="36.4" cy="62" rx="24" ry="4" pathLength="100" />
                <ellipse cx="36.4" cy="86" rx="22" ry="3.5" pathLength="100" />
              </svg>
            </div>
            <div ref={skidRef} className="ls-skid"><i /><i /><i /><i /></div>
          </div>
        </div>
      </div>
    </div>
  );
}
