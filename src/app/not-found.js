"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Icon } from "@/components/Icons";

// Deterministic particles — no Math.random() so SSR and client match.
const DOTS = [
  { id:0,  x:8,   delay:0,   dur:6,  r:2.5 },
  { id:1,  x:17,  delay:1.4, dur:8,  r:1.5 },
  { id:2,  x:26,  delay:0.7, dur:5,  r:3   },
  { id:3,  x:38,  delay:2.1, dur:7,  r:2   },
  { id:4,  x:47,  delay:0.3, dur:9,  r:1.5 },
  { id:5,  x:55,  delay:3.2, dur:6,  r:2.5 },
  { id:6,  x:63,  delay:1.0, dur:7,  r:1.5 },
  { id:7,  x:72,  delay:2.6, dur:5,  r:3   },
  { id:8,  x:82,  delay:0.5, dur:8,  r:2   },
  { id:9,  x:91,  delay:3.8, dur:6,  r:1.5 },
  { id:10, x:12,  delay:4.2, dur:7,  r:2   },
  { id:11, x:33,  delay:1.9, dur:9,  r:1.5 },
  { id:12, x:58,  delay:3.0, dur:5,  r:2.5 },
  { id:13, x:78,  delay:0.9, dur:8,  r:2   },
  { id:14, x:95,  delay:2.4, dur:6,  r:1.5 },
];

export default function NotFound() {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);

  return (
    <>
      <style>{`
        @keyframes floatY {
          0%,100% { transform: translateY(0px) rotate(-1deg); }
          50%      { transform: translateY(-18px) rotate(1deg); }
        }
        @keyframes rise {
          0%   { transform: translateY(0);    opacity: 0;   }
          10%  { opacity: .6; }
          90%  { opacity: .4; }
          100% { transform: translateY(-105vh); opacity: 0; }
        }
        @keyframes shimmer404 {
          0%   { background-position: 200% center; }
          100% { background-position: -200% center; }
        }
        @keyframes glowPulse {
          0%,100% { opacity: .35; transform: scale(1); }
          50%     { opacity: .65; transform: scale(1.08); }
        }
        @keyframes orbDrift {
          0%,100% { transform: translate(0,0); }
          33%     { transform: translate(30px,-20px); }
          66%     { transform: translate(-20px,15px); }
        }
        @keyframes lineGrow {
          from { transform: scaleX(0); }
          to   { transform: scaleX(1); }
        }
        @keyframes fadeUp {
          from { opacity:0; transform:translateY(20px); }
          to   { opacity:1; transform:translateY(0); }
        }
        .animate-float    { animation: floatY 4s ease-in-out infinite; }
        .animate-shimmer  {
          background: linear-gradient(90deg,#fff 0%,#1558C9 20%,#D4FF24 40%,#fff 60%,#1558C9 80%,#fff 100%);
          background-size: 300% auto;
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
          animation: shimmer404 5s linear infinite;
        }
        .animate-glow-pulse { animation: glowPulse 3s ease-in-out infinite; }
        .orb-drift          { animation: orbDrift 10s ease-in-out infinite; }
        .orb-drift-slow     { animation: orbDrift 14s ease-in-out infinite reverse; }
        .line-grow          { animation: lineGrow .8s cubic-bezier(.4,0,.2,1) .3s both; }
        .fade-up-1          { animation: fadeUp .7s ease .15s both; }
        .fade-up-2          { animation: fadeUp .7s ease .3s  both; }
        .fade-up-3          { animation: fadeUp .7s ease .45s both; }
        .fade-up-4          { animation: fadeUp .7s ease .6s  both; }
        .fade-up-5          { animation: fadeUp .7s ease .75s both; }
      `}</style>

      <main className="min-h-screen bg-ink-950 relative overflow-hidden flex flex-col select-none">

        {/* ── Layered atmospheric glows ── */}
        <div className="absolute inset-0 pointer-events-none" aria-hidden>
          <div className="orb-drift absolute -top-32 -left-32 w-[560px] h-[560px] rounded-full bg-brand-600/25 blur-[130px]" />
          <div className="orb-drift-slow absolute -bottom-40 -right-40 w-[480px] h-[480px] rounded-full bg-brand-800/20 blur-[110px]" />
          <div className="animate-glow-pulse absolute top-[55%] left-[55%] w-[320px] h-[320px] rounded-full bg-lime-400/8 blur-[90px]" />
        </div>

        {/* ── Grain + subtle vignette ── */}
        <div className="absolute inset-0 grain opacity-60 pointer-events-none" aria-hidden />
        <div className="absolute inset-0 pointer-events-none" style={{ background:"radial-gradient(ellipse at center,transparent 50%,rgba(3,4,7,.7))" }} aria-hidden />

        {/* ── Ice-crack SVG lines ── */}
        <svg className="absolute inset-0 w-full h-full pointer-events-none" preserveAspectRatio="xMidYMid slice" aria-hidden>
          <line x1="10%" y1="0"    x2="28%" y2="55%"  stroke="#1558C9" strokeWidth="1"   opacity=".12" />
          <line x1="28%" y1="55%"  x2="12%" y2="100%" stroke="#1558C9" strokeWidth="1"   opacity=".12" />
          <line x1="28%" y1="55%"  x2="42%" y2="80%"  stroke="#1558C9" strokeWidth=".6"  opacity=".08" />
          <line x1="42%" y1="80%"  x2="38%" y2="100%" stroke="#1558C9" strokeWidth=".4"  opacity=".06" />
          <line x1="88%" y1="0"    x2="70%" y2="38%"  stroke="#1558C9" strokeWidth="1"   opacity=".12" />
          <line x1="70%" y1="38%"  x2="85%" y2="100%" stroke="#1558C9" strokeWidth="1"   opacity=".12" />
          <line x1="70%" y1="38%"  x2="52%" y2="62%"  stroke="#1558C9" strokeWidth=".6"  opacity=".08" />
          <line x1="52%" y1="62%"  x2="58%" y2="100%" stroke="#1558C9" strokeWidth=".4"  opacity=".06" />
          {/* corner frost */}
          <line x1="0"   y1="20%"  x2="6%"  y2="30%"  stroke="#D4FF24" strokeWidth=".5"  opacity=".07" />
          <line x1="6%"  y1="30%"  x2="0"   y2="38%"  stroke="#D4FF24" strokeWidth=".3"  opacity=".05" />
          <line x1="100%" y1="70%" x2="94%" y2="80%"  stroke="#D4FF24" strokeWidth=".5"  opacity=".07" />
          <line x1="94%" y1="80%"  x2="100%"y2="88%"  stroke="#D4FF24" strokeWidth=".3"  opacity=".05" />
        </svg>

        {/* ── Rising ice particles (client only) ── */}
        {ready && DOTS.map(d => (
          <div
            key={d.id}
            className="absolute bottom-0 rounded-full bg-brand-400/40"
            style={{
              left:`${d.x}%`,
              width: d.r * 2,
              height: d.r * 2,
              animation:`rise ${d.dur}s linear ${d.delay}s infinite`,
            }}
          />
        ))}

        {/* ── Top nav ── */}
        <nav className="relative z-10 flex items-center justify-between px-6 sm:px-10 py-5">
          <Link href="/" className="text-[13px] font-semibold text-ink-400 hover:text-white transition-colors inline-flex items-center gap-1.5">
            <Icon.ArrowLeft width={14} height={14} /> Back to site
          </Link>
          <Link href="/login" className="text-[13px] font-semibold text-ink-400 hover:text-white transition-colors inline-flex items-center gap-1.5">
            <Icon.Lock width={13} height={13} /> Sign in
          </Link>
        </nav>

        {/* ── Main content ── */}
        <div className="relative z-10 flex-1 flex items-center justify-center px-5 pb-16 pt-4">
          <div className="text-center w-full max-w-[520px]">

            {/* Floating 404 */}
            <div className="relative inline-block animate-float fade-up-1">
              {/* Back-glow */}
              <div className="animate-glow-pulse absolute inset-0 scale-150 blur-[70px] rounded-full bg-brand-600/50 pointer-events-none" />
              {/* Number */}
              <span
                className="relative animate-shimmer font-display font-black"
                style={{ fontSize:"clamp(5.5rem,20vw,9.5rem)", letterSpacing:"-0.05em", lineHeight:1 }}
              >
                404
              </span>
            </div>

            {/* Divider line with label */}
            <div className="fade-up-2 flex items-center gap-3 my-5 px-4">
              <div className="line-grow flex-1 h-px bg-gradient-to-r from-transparent to-brand-600/50 origin-right" />
              <span className="text-lime-400 text-[10px] font-black uppercase tracking-[0.3em] whitespace-nowrap">
                Lost on the ice
              </span>
              <div className="line-grow flex-1 h-px bg-gradient-to-l from-transparent to-brand-600/50 origin-left" />
            </div>

            {/* Headline */}
            <h1 className="fade-up-3 font-display font-semibold tracking-tight text-white text-balance leading-[1.1]"
                style={{ fontSize:"clamp(1.9rem,5vw,2.8rem)" }}>
              You&apos;ve skated<br />
              <span className="text-lime-400">off the map.</span>
            </h1>

            {/* Body */}
            <p className="fade-up-4 text-ink-400 mt-4 text-[15px] leading-relaxed max-w-[380px] mx-auto text-balance">
              This page doesn&apos;t exist, was removed, or you don&apos;t have
              permission to view it. Unauthorized pages always appear as 404.
            </p>

            {/* Buttons */}
            <div className="fade-up-5 mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link
                href="/"
                className="group w-full sm:w-auto inline-flex items-center justify-center gap-2 h-12 px-7 rounded-2xl bg-white text-ink-950 text-sm font-bold shadow-lg shadow-black/20 hover:bg-ink-100 active:scale-[0.97] transition-all duration-150"
              >
                <Icon.Home width={15} height={15} className="transition-transform group-hover:-translate-x-0.5" />
                Back to home
              </Link>
              <Link
                href="/login"
                className="group w-full sm:w-auto inline-flex items-center justify-center gap-2 h-12 px-7 rounded-2xl bg-brand-600/15 ring-1 ring-brand-500/40 text-brand-200 text-sm font-bold hover:bg-brand-600/25 hover:ring-brand-400/60 active:scale-[0.97] transition-all duration-150"
              >
                <Icon.Shield width={15} height={15} className="transition-transform group-hover:scale-110" />
                Sign in to dashboard
              </Link>
            </div>

            {/* Footer */}
            <p className="mt-12 text-[11.5px] text-ink-600 flex items-center justify-center gap-1.5">
              <Icon.Lock width={11} height={11} />
              © {new Date().getFullYear()} Online Skating School
            </p>
          </div>
        </div>
      </main>
    </>
  );
}
