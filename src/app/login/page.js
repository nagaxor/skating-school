"use client";

import { useState } from "react";
import Link from "next/link";
import { Icon } from "@/components/Icons";
import { Logo } from "@/components/Brand";
import { RinkTrails } from "@/components/RinkTrails";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(() =>
    typeof window !== "undefined" && new URLSearchParams(window.location.search).get("reason") === "idle"
      ? "Your session expired after 10 minutes of inactivity. Please sign in again."
      : ""
  );
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [capsLock, setCapsLock] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    if (loading) return;
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        credentials: "same-origin",
        cache: "no-store",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Sign in failed");
        setLoading(false);
        return;
      }
      // Hard navigation so the new HTTP-only cookie is sent with the first
      // request for the protected server component tree.
      const next = new URLSearchParams(window.location.search).get("next") || "";
      window.location.assign(/^\/dashboard(\/[A-Za-z0-9/_-]*)?$/.test(next) ? next : "/dashboard");
    } catch {
      setError("Unable to reach the server. Please try again.");
      setLoading(false);
    }
  };

  // Always dark, like the public site (no white surfaces).
  const inputCls = "w-full h-12 px-4 rounded-xl text-[15px] bg-white/[0.05] text-white ring-1 ring-inset ring-white/10 hover:ring-white/20 focus:ring-2 focus:ring-lime-400 focus:bg-white/[0.07] outline-none transition placeholder:text-ink-500";

  return (
    <div className="min-h-screen grid lg:grid-cols-[1fr_1.05fr] bg-ink-950 text-white [color-scheme:dark]">
      {/* Showcase: a framed rink card with light trails gliding round its lanes, headline and feature chips */}
      <div className="hidden lg:flex relative p-3">
        <div className="relative flex-1 flex flex-col justify-between p-9 xl:p-10 text-white">
          {/* Framed card backdrop: cobalt glow, rink lanes with light trails gliding round them */}
          <div className="absolute inset-0 overflow-hidden rounded-[28px] ring-1 ring-inset ring-white/[0.08] bg-[radial-gradient(90%_70%_at_50%_0%,rgba(21,88,201,0.35),transparent_70%),linear-gradient(180deg,#0A1630_0%,#060912_100%)]" aria-hidden="true">
            <div className="rt-blob w-[70%] aspect-square -left-[15%] top-[30%] bg-[radial-gradient(closest-side,rgba(47,107,224,0.28),transparent)]" />
            <div className="rt-blob w-[55%] aspect-square -right-[10%] -bottom-[10%] bg-[radial-gradient(closest-side,rgba(212,255,36,0.10),transparent)] [animation-delay:-8s]" />
            <RinkTrails className="absolute inset-0 w-full h-full" />
            <div className="absolute inset-0 grain" />
            <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-[#060912] to-transparent" />
          </div>

          <Link href="/" className="relative w-fit" aria-label="Home"><Logo size={34} /></Link>

          {/* Motto, centred in the rink (the centre circle of RinkTrails rings it) */}
          <div className="relative flex-1 flex flex-col items-center justify-center text-center py-10">
            <div className="absolute w-[min(520px,90%)] aspect-square rounded-full bg-[radial-gradient(closest-side,rgba(6,9,18,0.75),transparent)]" aria-hidden="true" />
            <div className="relative flex w-fit items-center gap-2 rounded-full bg-white/[0.06] ring-1 ring-inset ring-white/10 backdrop-blur-sm pl-2.5 pr-3 py-1 text-[11.5px] font-semibold tracking-wide text-ink-200">
              <span className="relative flex w-2 h-2"><span className="absolute inset-0 rounded-full bg-lime-400 animate-ping opacity-60 motion-reduce:hidden" /><span className="relative w-2 h-2 rounded-full bg-lime-400" /></span>
              Member portal · 4 branches
            </div>
            <h2 className="relative font-display text-[34px] xl:text-[42px] leading-[1.08] font-semibold tracking-tight mt-5 max-w-[460px] text-balance">
              Every stride, <span className="text-lime-400">a little braver.</span>
            </h2>
            <p className="relative text-[14px] text-ink-300 mt-4 max-w-[360px]">Classes, attendance and fees for students, guardians and coaches, all in one place.</p>
          </div>

          <div className="relative text-center">
            <div className="flex flex-wrap justify-center gap-2">
              {[["QR attendance", Icon.Smartphone], ["Fees & receipts", Icon.Wallet], ["Class schedule", Icon.Calendar], ["Guardian portal", Icon.Shield]].map(([t, I]) => (
                <span key={t} className="inline-flex items-center gap-1.5 text-[12px] font-medium text-ink-200 bg-white/[0.06] backdrop-blur-sm ring-1 ring-inset ring-white/10 hover:ring-lime-400/40 hover:text-white transition rounded-full px-3 py-1.5">
                  <I width={13} height={13} className="text-lime-400" />{t}
                </span>
              ))}
            </div>
            <div className="text-[12px] text-ink-500 mt-4">© {new Date().getFullYear()} Online Skating School</div>
          </div>
        </div>
      </div>

      {/* Form */}
      <div className="relative flex flex-col px-5 sm:px-10 py-8 overflow-hidden bg-[radial-gradient(80%_60%_at_80%_0%,rgba(21,88,201,0.22),transparent_70%),radial-gradient(60%_50%_at_10%_100%,rgba(212,255,36,0.06),transparent_70%)]">
        <div className="flex items-center justify-between lg:justify-end gap-3">
          <Link href="/" className="lg:hidden" aria-label="Home"><Logo size={32} /></Link>
          <Link href="/" className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-white/[0.05] ring-1 ring-white/10 hover:ring-lime-400/40 hover:text-lime-400 text-ink-400 transition" aria-label="Home">
            <Icon.Home width={15} height={15} />
          </Link>
        </div>

        <div className="flex-1 flex items-center justify-center py-10">
          <div className="w-full max-w-[380px] animate-scaleIn">
            <h1 className="font-display text-[28px] font-semibold tracking-tight text-white mb-8">Welcome <span className="text-lime-400">back</span></h1>

            {error && (
              <div className="bg-red-500/[0.07] ring-1 ring-red-500/20 text-red-300 text-sm px-4 py-3 rounded-xl mb-5 flex items-start gap-2.5 animate-slideUp" role="alert">
                <Icon.AlertTriangle width={16} height={16} className="flex-shrink-0 mt-0.5" />
                {error}
              </div>
            )}

            <form onSubmit={handleLogin} className="space-y-5" noValidate>
              <div>
                <label htmlFor="email" className="text-[13px] font-semibold text-ink-300 block mb-2">Email</label>
                <input id="email" type="email" className={inputCls} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" autoComplete="username" required autoFocus />
              </div>
              <div>
                <label htmlFor="password" className="text-[13px] font-semibold text-ink-300 block mb-2">Password</label>
                <div className="relative">
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    className={inputCls + " pr-12"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    onKeyUp={(e) => setCapsLock(e.getModifierState?.("CapsLock"))}
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    required
                  />
                  <button type="button" onClick={() => setShowPassword((s) => !s)} className="absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-lg flex items-center justify-center text-ink-400 hover:text-white" aria-label={showPassword ? "Hide password" : "Show password"}>
                    <Icon.Eye width={17} height={17} />
                  </button>
                </div>
                {capsLock && <p className="text-[12px] text-gold-300 mt-2 inline-flex items-center gap-1.5"><Icon.Info width={13} height={13} /> Caps Lock is on</p>}
              </div>
              <button type="submit" disabled={loading || !email || !password} className="w-full h-14 bg-lime-400 text-ink-950 font-black text-xl uppercase tracking-widest rounded-2xl shadow-[0_0_32px_rgba(212,255,36,0.45)] hover:bg-lime-300 hover:shadow-[0_0_48px_rgba(212,255,36,0.65)] active:scale-[0.98] transition-all duration-150 disabled:opacity-40 disabled:shadow-none disabled:hover:bg-lime-400 flex items-center justify-center gap-2">
                {loading ? <><span className="w-5 h-5 border-[3px] border-current border-t-transparent rounded-full animate-spin" /></> : "GO!"}
              </button>
            </form>

          </div>
        </div>
      </div>
    </div>
  );
}
