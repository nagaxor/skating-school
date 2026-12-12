"use client";

import { useRef } from "react";
import Link from "next/link";
import { Icon } from "@/components/Icons";
import SiteShell, { dark, wrap } from "@/components/SiteShell";
import PortalPreview from "@/components/site/PortalPreview";
import { RinkStage } from "@/components/site/landing/RinkStage";
import IntroCountdown from "@/components/site/landing/IntroCountdown";
import { FinishLine, KineticTitle, MagneticWrap, Odometer, ProgramJourney } from "@/components/site/landing/landing";
import { useRipple } from "@/components/site/landing/ripple";
import { useStepScroll } from "@/components/site/landing/useStepScroll";
import { CONTACT, PROGRAMS, STATS } from "@/lib/site-content";

const TITLE = [
  [{ text: "Where" }, { text: "young" }],
  [{ text: "champions", className: "text-lime-400" }],
  [{ text: "learn" }, { text: "to" }],
  [{ text: "glide.", className: "text-brand-400" }],
];

// Program accent → card colour + readable chip text (lime is a fill with dark text).
const ACCENT = {
  brand: { color: "#2F6BE0", textColor: "#FFFFFF" },
  lime: { color: "#D4FF24", textColor: "#030407" },
  white: { color: "#ECEDF1", textColor: "#030407" },
};
const JOURNEY = PROGRAMS.map((p) => ({ ...p, ...(ACCENT[p.accent] || ACCENT.brand) }));

const ctaLime = "btn-ripple btn-shine cta-pulse group inline-flex items-center gap-2 bg-lime-400 hover:bg-lime-300 text-ink-950 text-sm sm:text-base font-bold px-5 sm:px-7 py-3.5 rounded-xl shadow-glow-lime active:scale-[0.97] transition";
const ctaGhost = "btn-ripple inline-flex items-center gap-2 bg-white/[0.06] hover:bg-white/[0.1] ring-1 ring-white/15 text-white text-sm sm:text-base font-semibold px-5 sm:px-7 py-3.5 rounded-xl active:scale-[0.97] transition";

export default function HomeContent() {
  const heroContentRef = useRef(null);
  useRipple();
  useStepScroll();

  return (
    <SiteShell>
      {/* First-visit countdown; the hero's entrance waits behind it (intro.css) and plays as it opens */}
      <IntroCountdown />
      {/* Hero: the rink canvas and the skater sit behind the copy */}
      <section className="hero relative min-h-[100svh] flex items-start lg:items-center overflow-clip pt-24 sm:pt-28 pb-[calc(27svh+96px)] lg:pb-24">
        <RinkStage contentRef={heroContentRef} />
        <div ref={heroContentRef} className={`${wrap} relative z-10 pointer-events-none [&_a]:pointer-events-auto [&_.hx-char]:pointer-events-auto`}>
          <div className="hx-rise inline-flex items-center gap-2 rounded-full bg-lime-400/10 ring-1 ring-lime-400/25 px-4 py-1.5 text-lime-400 text-xs font-semibold tracking-wide mb-6">
            <span className="w-1.5 h-1.5 rounded-full bg-lime-400 animate-pulse" />
            ADMISSIONS OPEN {new Date().getFullYear()}
          </div>
          <KineticTitle lines={TITLE} className="hx-title mb-6" />
          <p className="hx-rise hidden sm:block text-base sm:text-lg text-ink-300 max-w-lg leading-relaxed mb-7 sm:mb-9" style={{ "--d": "650ms" }}>
            Bangladesh&apos;s leading roller skating school. Professional coaching for ages 3 and up, across Dhaka&apos;s top skating venues.
          </p>
          <div className="hx-rise flex gap-2.5 sm:gap-3 flex-wrap mt-6 sm:mt-0" style={{ "--d": "780ms" }}>
            <MagneticWrap>
              <Link href="/admission" className={ctaLime}>Start admission <Icon.ArrowRight width={16} height={16} className="transition-transform group-hover:translate-x-0.5" /></Link>
            </MagneticWrap>
            <MagneticWrap>
              <a href="#programs" className={ctaGhost}>Explore programs</a>
            </MagneticWrap>
          </div>
          <div className="hx-rise mt-7 hidden sm:flex flex-wrap items-center gap-x-6 gap-y-2 text-[13px] text-ink-400" style={{ "--d": "900ms" }}>
            {["Ages 3 and up", "Safety-first coaching", "4 branches in Dhaka"].map((t) => (
              <span key={t} className="inline-flex items-center gap-2"><Icon.Check width={14} height={14} className="text-lime-400" />{t}</span>
            ))}
          </div>
        </div>
      </section>

      {/* Programs: on large screens the skater rides through each level as you scroll */}
      <ProgramJourney
        programs={JOURNEY}
        intro={
          <div className="max-w-xl">
            <p className={dark.eyebrow}>Programs</p>
            <h2 className="text-4xl lg:text-7xl font-black italic uppercase tracking-tight leading-[1.02] mt-3 mb-4">Training programs</h2>
            <p className="text-ink-300 leading-relaxed">Structured 4-month courses for every level, with safety training, gear guidance and a pathway to competition.</p>
            <Link href="/programs" className="mt-6 inline-flex items-center gap-1.5 text-[14px] font-semibold text-lime-400 hover:text-lime-300 pointer-events-auto">
              Compare all programs <Icon.ArrowRight width={15} height={15} />
            </Link>
          </div>
        }
      />

      {/* Parent portal */}
      {/* Fills the screen between the header and the phone Apply bar, so the next section never peeks in */}
      <section data-step className="relative py-5 sm:py-16 lg:py-10 min-h-[calc(100svh-64px-64px)] sm:min-h-[calc(100svh-72px-64px)] lg:min-h-[calc(100svh-73px)] flex flex-col justify-center">
        <div className={`${wrap} w-full grid lg:grid-cols-[1fr_0.9fr] gap-5 sm:gap-8 lg:gap-14 items-center`}>
          <div className="max-w-xl">
            <p className={dark.eyebrow}>Parent portal</p>
            <h2 className="text-[1.7rem] sm:text-5xl font-black italic uppercase tracking-tight leading-[1.04] mt-2 sm:mt-3">Follow every lap from your phone</h2>
            <p className="hidden sm:block text-[15px] sm:text-base text-ink-300 leading-relaxed mt-2.5 sm:mt-4">Attendance with check-in time, next class, fee balance and digital receipts for each child, in one secure account.</p>
            <div className="mt-4 sm:mt-6 flex flex-wrap items-center gap-x-2 gap-y-2.5 sm:gap-2.5">
              <Link href="/login" className={`hidden sm:inline-flex ${ctaGhost}`}><Icon.Lock width={15} height={15} className="text-brand-400" /> Portal sign in</Link>
              <Link href="/why-us" className="hidden sm:inline-flex items-center gap-1.5 px-1 sm:px-2 py-3 sm:py-3.5 text-[13px] sm:text-[14px] font-semibold text-ink-300 hover:text-white">Why families choose us <Icon.ArrowRight width={15} height={15} /></Link>
            </div>
          </div>
          <div className="max-w-xl w-full lg:justify-self-end"><PortalPreview /></div>
        </div>
        {/* At a glance: school summary figures */}
        <div className={`${wrap} w-full mt-4 sm:mt-8 lg:mt-10`}>
          <div className="grid grid-cols-4 rounded-2xl bg-white/[0.03] ring-1 ring-white/10 divide-x divide-white/10">
            {STATS.map((s, i) => <Odometer key={s.lbl} value={s.val} label={s.lbl} delay={i * 120} />)}
          </div>
        </div>
      </section>

      {/* Finish line CTA */}
      <FinishLine>
        <h2 className="finish-title mb-5">Ready to start skating?</h2>
        <div className="finish-sub">
          <p className="hidden sm:block text-ink-300 mb-6 sm:mb-8">Admission is open for all ages. It takes about five minutes.</p>
          <div className="flex gap-2.5 sm:gap-3 justify-center flex-wrap [&_a]:max-sm:px-4">
            <MagneticWrap>
              <Link href="/admission" className={ctaLime}>Apply for admission <Icon.ArrowRight width={16} height={16} /></Link>
            </MagneticWrap>
            <MagneticWrap>
              <a href={CONTACT.whatsapp} target="_blank" rel="noopener noreferrer" className={`hidden sm:inline-flex ${ctaGhost}`}><Icon.MessageCircle width={16} height={16} className="text-lime-400" /> Chat on WhatsApp</a>
            </MagneticWrap>
          </div>
        </div>
      </FinishLine>
    </SiteShell>
  );
}
