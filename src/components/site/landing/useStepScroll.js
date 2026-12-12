"use client";

import { useEffect } from "react";
import { clamp } from "./RinkStage";

// Same conditions as the programs ride: any screen at least 500px tall with motion allowed
// (phones in portrait too; phones in landscape and reduced motion keep native scrolling).
const STEP_QUERY = "(min-height: 500px) and (prefers-reduced-motion: no-preference)";
const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

// Every scroll target, top to bottom: the hero, each [data-step] section placed just under the
// fixed header, the programs ride's own stops (data-stops), and the end of the page.
function steps() {
  const vh = window.innerHeight;
  const navH = document.querySelector("[data-site-nav]")?.getBoundingClientRect().bottom || 0;
  const barH = document.querySelector("[data-bottom-bar]")?.offsetHeight || 0; // phone "Apply" bar (0 when hidden)
  const maxY = document.documentElement.scrollHeight - vh;
  const out = [0, maxY];
  for (const el of document.querySelectorAll("[data-step]")) {
    const top = el.getBoundingClientRect().top + window.scrollY;
    if (el.dataset.stops) {
      const range = el.offsetHeight - vh;
      for (const p of JSON.parse(el.dataset.stops)) out.push(top + p * range);
      continue;
    }
    const start = top - navH + Number(el.dataset.stepOffset || 0); // optional data-step-offset nudge
    out.push(start);
    // Tall sections (e.g. on phones): a screen at a time, ending on a screen that shows the section's bottom.
    const view = vh - navH - barH;
    const end = start + el.offsetHeight - view;
    // A leftover smaller than a fifth of a screen is only padding: no extra step for it.
    for (let y = start + view; y < end - view * 0.2; y += view) out.push(y);
    if (end > start + view * 0.2) out.push(end);
  }
  const sorted = out.map((y) => Math.round(clamp(y, 0, maxY))).sort((a, b) => a - b);
  return sorted.filter((y, i) => i === 0 || y - sorted[i - 1] > 48); // a nudge of a few pixels is not a step
}

// One wheel gesture, swipe or key press = one step (section, or programs card).
export function useStepScroll() {
  useEffect(() => {
    const mq = window.matchMedia?.(STEP_QUERY);
    if (!mq) return;
    const root = document.documentElement;
    let raf = 0, animating = false, lockUntil = 0;

    const sync = () => { if (mq.matches) root.dataset.stepScroll = "on"; else delete root.dataset.stepScroll; };
    sync();

    const go = (dir) => {
      const y = window.scrollY;
      const list = steps();
      const target = dir > 0 ? list.find((s) => s > y + 4) : [...list].reverse().find((s) => s < y - 4);
      if (target == null) return;
      const from = y, dy = target - from;
      const duration = clamp(520 + Math.abs(dy) * 0.25, 650, 1000);
      const t0 = performance.now();
      animating = true;
      const frame = (now) => {
        const t = Math.min(1, (now - t0) / duration);
        window.scrollTo({ top: from + dy * easeInOutCubic(t), behavior: "instant" });
        if (t < 1) raf = requestAnimationFrame(frame);
        else { animating = false; lockUntil = performance.now() + 250; }
      };
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(frame);
    };

    // While the first-visit intro covers the page, its taps and keys are the intro's (intro-engine.js).
    const introUp = () => root.classList.contains("intro-on");

    const onWheel = (e) => {
      if (!mq.matches || introUp() || e.ctrlKey || Math.abs(e.deltaY) < Math.abs(e.deltaX)) return; // pinch-zoom / sideways
      e.preventDefault();
      const now = performance.now();
      // A trackpad flick keeps firing for ~1 s; any event while busy extends the lock, so one flick = one step.
      if (animating || now < lockUntil) { lockUntil = Math.max(lockUntil, now + 180); return; }
      if (Math.abs(e.deltaY) < 2) return;
      go(Math.sign(e.deltaY));
    };

    // Touch: a swipe is one step (up = next). Inside the programs ride a sideways swipe works too.
    let touch = null;
    const onTouchStart = (e) => {
      const t = e.touches[0];
      touch = mq.matches && !introUp() && e.touches.length === 1 && !e.target.closest?.("[data-site-nav]")
        ? { x: t.clientX, y: t.clientY, ride: !!e.target.closest?.("#programs") } : null;
    };
    const onTouchMove = (e) => { if (touch && e.cancelable) e.preventDefault(); };
    const onTouchEnd = (e) => {
      if (!touch) return;
      const t = e.changedTouches[0];
      const dx = touch.x - t.clientX, dy = touch.y - t.clientY;
      const sideways = touch.ride && Math.abs(dx) > Math.abs(dy);
      const d = sideways ? dx : dy;
      touch = null;
      if (Math.abs(d) < 30 || animating) return;
      go(Math.sign(d));
    };

    const onKey = (e) => {
      if (!mq.matches || introUp() || e.ctrlKey || e.altKey || e.metaKey) return;
      const el = e.target;
      if (el.closest?.("input, textarea, select, [contenteditable='true']")) return;
      const down = e.key === "ArrowDown" || e.key === "PageDown" || (e.key === " " && !e.shiftKey);
      const up = e.key === "ArrowUp" || e.key === "PageUp" || (e.key === " " && e.shiftKey);
      if (!down && !up) return;
      if (e.key === " " && el.closest?.("button, a")) return;
      e.preventDefault();
      if (!animating) go(down ? 1 : -1);
    };

    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("keydown", onKey);
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: false });
    window.addEventListener("touchend", onTouchEnd, { passive: true });
    mq.addEventListener?.("change", sync);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onTouchEnd);
      mq.removeEventListener?.("change", sync);
      delete root.dataset.stepScroll;
    };
  }, []);
}
