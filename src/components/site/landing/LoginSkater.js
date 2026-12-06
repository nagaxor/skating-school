"use client";

import { useEffect, useRef } from "react";
import { SkaterScene } from "./Skater";
import { SkaterFront } from "./SkaterFront";
import "@/app/landing.css";

// sessionStorage key: the navbar's ScrollRider stores its on-screen box here when a Sign in link is
// clicked, so the login page can start this skater exactly where that one was.
export const RIDER_HANDOFF_KEY = "oss-rider";

// The rig's standing view with the same left, top and height as FIGURE_VIEWBOX (so the navbar rider's
// box maps onto it exactly), widened so the seated front figure fits as well.
const VIEWBOX = "84 30 110 92";
const FEET = { x: 0.295, y: 0.94 }; // the wheels' floor contact, as fractions of the box

const easeOut = (t) => 1 - (1 - t) ** 3;

// Login showcase: the skater skates in (from the navbar rider's spot when the visitor came through
// Sign in, else from the panel's left edge), growing as it comes nearer, glides to a stop, squats, turns
// to face the visitor and plops down on the floor with its legs stretched out in a V, then sits there
// breathing, tilting its head, blinking and wiggling its skates. The side view is Skater.js, the seated
// front view SkaterFront.js; the poses are CSS (.ls-figure / .ls-front in landing.css), this only moves
// the figure and sequences them.
export function LoginSkater() {
  const boxRef = useRef(null);
  const moveRef = useRef(null);
  const turnRef = useRef(null);
  const plopRef = useRef(null);
  const figRef = useRef(null);
  const frontRef = useRef(null);

  useEffect(() => {
    const box = boxRef.current, move = moveRef.current, turn = turnRef.current, plop = plopRef.current, fig = figRef.current, front = frontRef.current;
    // The handoff stays stored until the skater has sat down (React's dev mode runs this effect twice,
    // so reading must not use it up); the freshness check keeps a stale one from being replayed.
    let hand = null;
    try { hand = JSON.parse(sessionStorage.getItem(RIDER_HANDOFF_KEY) || "null"); } catch {}
    const forget = () => { try { sessionStorage.removeItem(RIDER_HANDOFF_KEY); } catch {} };
    const b = box.getBoundingClientRect();
    const reveal = () => move.removeAttribute("data-hidden");
    const turnOut = () => fig.classList.add("is-out");
    const turnIn = () => front.classList.add("is-in");
    if (!b.width || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      forget(); // narrow screens hide the showcase panel; reduced motion just shows it seated
      turnOut();
      front.dataset.pose = "sit";
      turnIn();
      front.classList.add("is-idle");
      reveal();
      return;
    }
    front.dataset.pose = "fall"; // set while it is still hidden, so it turns in already in that pose

    // Where the feet meet the floor: from the start to the seat.
    const W = b.width, H = b.height;
    const end = { x: b.left + FEET.x * W, y: b.top + FEET.y * H };
    const fresh = hand && Date.now() - hand.t < 6000 && Number.isFinite(hand.x) && Number.isFinite(hand.y) && hand.h > 0 && hand.h < H * 0.9;
    const s0 = fresh ? hand.h / H : 1;
    const start = fresh
      ? { x: hand.x + FEET.x * W * s0, y: hand.y + FEET.y * H * s0 }
      : { x: (box.offsetParent?.getBoundingClientRect().left ?? 0) - 0.35 * W, y: end.y };
    const dx = end.x - start.x, dy = end.y - start.y, len = Math.hypot(dx, dy) || 1;
    // From the navbar it comes nearer across the rink: its size is set by its distance (which eases out to
    // the seat, so it grows slowly while far and fast when close, like a real approach), and its place on
    // screen follows partly that size and partly the clock, so it darts off at once. The path arcs gently
    // upward, away from the screen edge. Without a handoff it simply rolls in from the left at full size.
    const bow = fresh ? 0.05 * len : 0;
    const up = -dx / len > 0 ? -1 : 1; // the arc's normal always points up the screen
    const nx = (dy / len) * up, ny = (-dx / len) * up;
    const dur = fresh ? 1900 : 1400;
    if (dx < 0) turn.classList.add("is-left"); // coming from the right: faces left until it turns to the front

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

    const timers = [
      setTimeout(() => { fig.dataset.pose = "glide"; }, dur * (fresh ? 0.72 : 0.62)), // almost there: stops pushing
      setTimeout(() => { fig.dataset.pose = "squat"; }, dur - 80), // bends its knees as it rolls to a stop,
      setTimeout(turnOut, dur + 160), // turns to face the visitor...
      setTimeout(turnIn, dur + 270),
      setTimeout(() => { front.dataset.pose = "sit"; forget(); }, dur + 340), // ...and drops onto the floor
      setTimeout(() => plop.classList.add("is-plop"), dur + 580), // the moment the seat hits the floor
      setTimeout(() => front.classList.add("is-idle"), dur + 1400),
    ];
    return () => {
      cancelAnimationFrame(raf);
      timers.forEach(clearTimeout);
      // back to the initial state, so a re-run (dev double effects, fast refresh) starts clean
      move.setAttribute("data-hidden", "");
      move.style.transform = "";
      turn.classList.remove("is-left");
      plop.classList.remove("is-plop");
      fig.classList.remove("is-out");
      front.classList.remove("is-in", "is-idle");
      delete fig.dataset.pose;
      delete front.dataset.pose;
    };
  }, []);

  return (
    <div ref={boxRef} className="ls-box" aria-hidden="true">
      <div ref={moveRef} className="ls-move" data-hidden="">
        <div ref={plopRef} className="ls-plop">
          <div ref={turnRef} className="ls-turn">
            <div ref={figRef} className="ls-figure">
              <SkaterScene travel viewBox={VIEWBOX} className="w-full h-full hero-rig" />
            </div>
          </div>
          <div ref={frontRef} className="ls-front">
            <SkaterFront viewBox={VIEWBOX} className="w-full h-full" />
          </div>
          <div className="ls-dust"><i /><i /><i /></div>
        </div>
      </div>
    </div>
  );
}
