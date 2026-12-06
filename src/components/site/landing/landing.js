"use client";

import { useEffect, useRef, useState } from "react";
import { Confetti } from "./Confetti";
import { SkaterScene } from "./Skater";
import { RIDER_HANDOFF_KEY } from "./LoginSkater";
import { FIGURE_VIEWBOX, FIGURE_WHEELS, clamp, easeInOut, reducedMotion } from "./RinkStage";
import "@/app/landing.css";

// Runs once when the element first scrolls on screen.
function useInView(threshold = 0.3) {
  const ref = useRef(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") { setSeen(true); return; }
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { setSeen(true); io.disconnect(); }
    }, { threshold });
    io.observe(el);
    return () => io.disconnect();
  }, [threshold]);
  return [ref, seen];
}

// Headline whose letters skate in one by one and brake hard into place. Screen
// readers get the plain sentence; the split letters are hidden from them.
export function KineticTitle({ lines, className = "" }) {
  let n = 0;
  return (
    <h1 className={className}>
      <span className="sr-only">{lines.map((l) => l.map((w) => w.text).join(" ")).join(" ")}</span>
      <span aria-hidden="true" className="block">
        {lines.map((words, li) => (
          <span key={li} className="block whitespace-nowrap">
            {words.map((w, wi) => (
              <span key={wi} className={`inline-block ${wi ? "ml-[0.24em]" : ""} ${w.className || ""}`}>
                {[...w.text].map((ch, ci) => (
                  <span key={ci} className="hx-char" style={{ "--i": n++ }}>{ch}</span>
                ))}
              </span>
            ))}
          </span>
        ))}
      </span>
    </h1>
  );
}

// Slot-machine digits that spin to their value when they scroll into view.
export function Odometer({ value, label, delay = 0 }) {
  const [ref, seen] = useInView(0.4);
  return (
    <div ref={ref} className="stat-cell">
      <div className="stat-value" role="img" aria-label={value}>
        {[...value].map((ch, i) => (/\d/.test(ch) ? (
          <span key={i} className="odo" aria-hidden="true">
            <span
              className="odo-col"
              style={{ transform: `translateY(-${seen ? (Number(ch) + 20) * (100 / 30) : 0}%)`, transitionDelay: `${delay + i * 90}ms` }}
            >
              {Array.from({ length: 30 }, (_, n) => <span key={n}>{n % 10}</span>)}
            </span>
          </span>
        ) : (
          <span key={i} aria-hidden="true" className={`odo-suffix ${seen ? "is-on" : ""}`} style={{ whiteSpace: "pre", transitionDelay: `${delay + 900}ms` }}>{ch}</span>
        )))}
      </div>
      <div className="stat-label">{label}</div>
    </div>
  );
}

const JOURNEY_QUERY = "(min-height: 500px) and (prefers-reduced-motion: no-preference)";
// Where a card sits when it is "in focus": a little in from the left (phones use almost the full width).
const anchor = () => window.innerWidth * (window.innerWidth < 1024 ? 0.06 : 0.2);

// Pinned section (phones, tablets and desktops alike): scrolling drives the skater along the rink,
// launching off a ramp and flipping into each level. The flip is tied to scroll
// position, so scrolling back rewinds it. Very short screens and reduced motion get
// the same content as an ordinary stack of cards (see .jr rules in landing.css).
export function ProgramJourney({ intro, programs }) {
  const sectionRef = useRef(null);
  const trackRef = useRef(null);
  const riderRef = useRef(null);
  const fillRef = useRef(null);
  const stopsRef = useRef([]); // scroll progress (0..1) at which each panel is in focus
  const [active, setActive] = useState(0);

  // Scroll the page so panel i is the one in focus.
  const goTo = (i) => {
    const section = sectionRef.current;
    const p = stopsRef.current[i];
    if (!section || p == null) return;
    const top = section.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: top + p * (section.offsetHeight - window.innerHeight), behavior: "smooth" });
  };

  useEffect(() => {
    const section = sectionRef.current;
    const track = trackRef.current;
    const rider = riderRef.current;
    const mq = window.matchMedia?.(JOURNEY_QUERY);
    if (!mq) return;
    let raf = 0, smooth = -1, last = 0, idle = 0, shown = -1, stop = () => {};

    const run = () => {
      stop();
      if (!mq.matches) {
        track.style.transform = "";
        return;
      }
      const panels = [...track.querySelectorAll(".jr-panel")];
      const ramps = [...track.querySelectorAll(".jr-ramp")];
      const measure = () => {
        const maxShift = Math.max(1, track.scrollWidth - window.innerWidth);
        stopsRef.current = panels.map((p) => clamp((p.offsetLeft - anchor()) / maxShift, 0, 1));
        section.dataset.stops = JSON.stringify(stopsRef.current); // read by useStepScroll
      };
      measure();

      // Div-wise: when scrolling pauses, never leave the rink half on screen.
      const settle = () => {
        if (document.documentElement.dataset.stepScroll === "on") return; // useStepScroll already lands on exact stops
        const rect = section.getBoundingClientRect();
        const vh = window.innerHeight;
        const range = section.offsetHeight - vh;
        const glide = (dy) => { if (Math.abs(dy) > 8) window.scrollTo({ top: window.scrollY + dy, behavior: "smooth" }); };
        // Leaving: rink partly above, next section partly below → finish one way or the other.
        if (rect.bottom > 0 && rect.bottom < vh) {
          const navH = document.querySelector("nav")?.getBoundingClientRect().bottom || 0; // fixed header covers the top
          glide(rect.bottom > vh / 2 ? rect.bottom - vh : rect.bottom - navH);
          return;
        }
        // Arriving: rink mostly in view but not pinned yet → pin it.
        if (rect.top > 0 && rect.top < vh / 2) { glide(rect.top); return; }
        const prog = -rect.top / range;
        if (prog <= 0.01 || prog >= 0.99) return;
        const stops = stopsRef.current;
        let best = 0;
        stops.forEach((s, i) => { if (Math.abs(s - prog) < Math.abs(stops[best] - prog)) best = i; });
        if (Math.abs(stops[best] - prog) * range > 8) goTo(best);
      };
      const onScroll = () => { clearTimeout(idle); idle = setTimeout(settle, 160); };
      window.addEventListener("scroll", onScroll, { passive: true });
      window.addEventListener("resize", measure);

      const frame = (now) => {
        if (!section.isConnected) return; // page left: a frame can still fire before the unmount cleanup runs
        raf = requestAnimationFrame(frame);
        const rect = section.getBoundingClientRect();
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        if (rect.bottom < -vh || rect.top > vh * 2) { last = now; return; } // nowhere near the viewport
        const target = clamp(-rect.top / (rect.height - vh), 0, 1);
        // Frame-rate independent easing: same glide on 60 Hz and 120 Hz screens.
        const dt = last ? Math.min(64, now - last) : 16;
        last = now;
        smooth = smooth < 0 ? target : smooth + (target - smooth) * (1 - Math.exp(-dt / 110));
        const shift = smooth * (track.scrollWidth - vw);
        track.style.transform = `translate3d(${-shift}px, 0, 0)`;
        if (fillRef.current) fillRef.current.style.transform = `scaleX(${smooth})`;

        let focus = 0, focusNear = -1;
        panels.forEach((p, i) => {
          const left = p.offsetLeft - shift;
          const near = clamp(1 - Math.abs(left - anchor()) / (vw * 0.62), 0, 1);
          p.style.setProperty("--near", near.toFixed(3));
          if (near > focusNear) { focusNear = near; focus = i; }
        });
        if (focus !== shown) { shown = focus; setActive(focus); }

        // Each ramp launches the rider as it passes under them.
        const riderX = rider.offsetLeft + rider.offsetWidth * FIGURE_WHEELS.x;
        const jumpLen = vw * 0.26;
        let lift = 0, spin = 0;
        for (const r of ramps) {
          const rampEnd = r.offsetParent.offsetLeft + r.offsetLeft + r.offsetWidth - shift;
          const u = (riderX - rampEnd) / jumpLen;
          if (u > 0 && u < 1) {
            lift = -Math.sin(Math.PI * u) * vh * 0.24;
            spin = -360 * easeInOut(u);
          } else if (u <= 0 && u > -r.offsetWidth / jumpLen) {
            // Rolling up the ramp's slope
            lift = (u * jumpLen + r.offsetWidth) / r.offsetWidth * -r.offsetHeight;
            lift = Math.min(0, lift);
          }
        }
        rider.firstElementChild.style.transform = `translate3d(0, ${lift}px, 0) rotate(${spin}deg)`;
      };
      raf = requestAnimationFrame(frame);
      stop = () => {
        cancelAnimationFrame(raf);
        clearTimeout(idle);
        window.removeEventListener("scroll", onScroll);
        window.removeEventListener("resize", measure);
      };
    };

    run();
    mq.addEventListener?.("change", run);
    return () => { stop(); mq.removeEventListener?.("change", run); };
  }, []);

  return (
    <section id="programs" ref={sectionRef} data-step className="jr scroll-mt-14 sm:scroll-mt-16">
      <div className="jr-pin">
        <div className="jr-floor" aria-hidden="true" />
        <div ref={trackRef} className="jr-track">
          <div className="jr-panel jr-intro">{intro}</div>
          {programs.map((p, i) => (
            <article key={p.title} className="jr-panel" style={{ "--c": p.color, "--ct": p.textColor }}>
              <div className="jr-ramp" aria-hidden="true" />
              <div className="jr-card">
                <span className="jr-num" aria-hidden="true">0{i + 1}</span>
                <span className="jr-age">{p.age}</span>
                <h3 className="jr-title">{p.title} Course</h3>
                <p className="jr-desc">{p.desc}</p>
                {p.fee && <p className="jr-fee">৳{p.fee}<span> / month</span></p>}
              </div>
            </article>
          ))}
        </div>
        <div ref={riderRef} className="jr-rider" aria-hidden="true">
          <div><SkaterScene travel viewBox={FIGURE_VIEWBOX} className="w-full h-full hero-rig" /></div>
        </div>
        <div className="jr-progress">
          <div ref={fillRef} className="jr-progress-fill" aria-hidden="true" />
          <div className="jr-progress-labels">
            {programs.map((p, i) => (
              <button key={p.title} type="button" onClick={() => goTo(i + 1)} aria-label={`Show ${p.title} course`}
                className={active === i + 1 ? "is-active" : ""}>{p.title}</button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

// A tiny skater rides the bottom edge of the navbar as a reading-progress bar. Clicking a Sign in link
// hands it over to the login page: its on-screen box is saved, and LoginSkater starts from there.
export function ScrollRider() {
  const riderRef = useRef(null);
  const lineRef = useRef(null);

  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const doc = document.documentElement;
      const p = clamp(window.scrollY / Math.max(1, doc.scrollHeight - window.innerHeight), 0, 1);
      if (lineRef.current) lineRef.current.style.transform = `scaleX(${p})`;
      if (riderRef.current) riderRef.current.style.transform = `translate3d(${p * (window.innerWidth - 26)}px, 0, 0)`;
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    const onClick = (e) => {
      if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || !e.target.closest?.('a[href="/login"]')) return;
      const r = riderRef.current?.getBoundingClientRect();
      if (!r?.width) return; // hidden on phones
      try { sessionStorage.setItem(RIDER_HANDOFF_KEY, JSON.stringify({ x: r.left, y: r.top, h: r.height, t: Date.now() })); } catch {}
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    document.addEventListener("click", onClick, true);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      document.removeEventListener("click", onClick, true);
    };
  }, []);

  return (
    <div className="absolute left-0 right-0 bottom-0 h-0 pointer-events-none" aria-hidden="true">
      <div ref={lineRef} className="scroll-line" />
      <div ref={riderRef} className="scroll-rider">
        <SkaterScene travel viewBox={FIGURE_VIEWBOX} className="w-full h-full hero-rig" />
      </div>
    </div>
  );
}

// Finish line: the headline slams in under a racing checker flag and confetti goes off.
export function FinishLine({ children }) {
  const [ref, seen] = useInView(0.45);

  // Finish + footer together fill at least one screen below the header, so the last
  // screen never shows a sliver of the section above.
  useEffect(() => {
    const section = ref.current;
    const fit = () => {
      const navH = document.querySelector("[data-site-nav]")?.offsetHeight || 0;
      const footH = document.querySelector("footer")?.offsetHeight || 0;
      section.style.minHeight = `${Math.max(0, window.innerHeight - navH - footH)}px`;
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [ref]);

  return (
    <section ref={ref} data-step className={`finish ${seen ? "is-on" : ""} flex flex-col justify-center py-11 sm:py-14 px-5 sm:px-6 text-center`}>
      <div className="finish-flag" aria-hidden="true" />
      <div className="finish-beam" aria-hidden="true" />
      {seen && (
        <div aria-hidden="true">
          <div className="finish-pop" style={{ left: "18%" }}><Confetti count={28} /></div>
          <div className="finish-pop" style={{ left: "50%" }}><Confetti count={36} /></div>
          <div className="finish-pop" style={{ left: "82%" }}><Confetti count={28} /></div>
        </div>
      )}
      <div className="relative z-10 max-w-3xl mx-auto">{children}</div>
    </section>
  );
}

// Button that leans toward the cursor, then springs back when it leaves.
export function MagneticWrap({ children, className = "" }) {
  const ref = useRef(null);
  const onMove = (e) => {
    if (e.pointerType !== "mouse" || reducedMotion()) return;
    const r = ref.current.getBoundingClientRect();
    const x = (e.clientX - r.left - r.width / 2) * 0.25;
    const y = (e.clientY - r.top - r.height / 2) * 0.35;
    ref.current.style.transform = `translate3d(${x}px, ${y}px, 0)`;
  };
  const onLeave = () => { ref.current.style.transform = ""; };
  return (
    <span ref={ref} onPointerMove={onMove} onPointerLeave={onLeave} className={`magnetic ${className}`}>{children}</span>
  );
}
