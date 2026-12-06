"use client";

import { useState } from "react";
import Link from "next/link";
import { Icon } from "@/components/Icons";
import { Logo, RinkLines } from "@/components/Brand";
import { LoginSkater } from "@/components/site/landing/LoginSkater";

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
      {/* Showcase: the rink, where the skater from the site's navbar skates in and sits down. The
          backdrop clips itself; the panel doesn't, so the skater can come in from anywhere on screen. */}
      <div className="hidden lg:flex relative bg-ink-950 text-white flex-col justify-between p-12">
        <div className="absolute inset-0 overflow-hidden" aria-hidden="true">
          <RinkLines className="absolute inset-0 w-full h-full" />
          <div className="absolute inset-0 grain" />
          <div className="absolute -bottom-40 -left-20 w-[600px] h-[500px] bg-[radial-gradient(closest-side,rgba(47,107,224,0.25),transparent)]" />
        </div>
        <Link href="/" className="relative" aria-label="Home"><Logo size={36} /></Link>
        <LoginSkater />
        <div className="relative text-[12px] text-ink-500">© {new Date().getFullYear()} Online Skating School</div>
      </div>

      {/* Form */}
      <div className="relative flex flex-col px-5 sm:px-10 py-8 overflow-hidden bg-[radial-gradient(80%_60%_at_80%_0%,rgba(21,88,201,0.22),transparent_70%),radial-gradient(60%_50%_at_10%_100%,rgba(212,255,36,0.06),transparent_70%)]">
        <div className="flex items-center justify-between lg:justify-end">
          <Link href="/" className="lg:hidden" aria-label="Home"><Logo size={32} /></Link>
          <Link href="/" className="text-[13px] font-medium text-ink-400 hover:text-lime-400 inline-flex items-center gap-1.5 transition-colors">
            <Icon.ArrowLeft width={14} height={14} /> Back to site
          </Link>
        </div>

        <div className="flex-1 flex items-center justify-center py-10">
          <div className="w-full max-w-[380px] animate-scaleIn">
            <h1 className="font-display text-[28px] font-semibold tracking-tight text-white">Welcome <span className="text-lime-400">back</span></h1>
            <p className="text-[14.5px] text-ink-400 mt-1.5 mb-8">Sign in to your Online Skating School portal.</p>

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
              <button type="submit" disabled={loading || !email || !password} className="w-full h-12 bg-lime-400 text-ink-950 font-bold rounded-xl hover:bg-lime-300 hover:shadow-glow-lime active:scale-[0.99] transition disabled:opacity-40 disabled:hover:shadow-none disabled:hover:bg-lime-400 flex items-center justify-center gap-2">
                {loading ? <><span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" /> Signing in…</> : <>Sign in <Icon.ArrowRight width={16} height={16} /></>}
              </button>
            </form>

            <div className="mt-8 rounded-2xl bg-white/[0.04] ring-1 ring-white/[0.08] p-4 text-[13px] text-ink-400 leading-relaxed">
              <span className="font-semibold text-white">New student?</span>{" "}
              <Link href="/admission" className="font-semibold text-lime-400 hover:underline underline-offset-2">Apply for admission</Link>. Staff accounts are created by your administrator. Forgot your password? Ask your administrator to reset it.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
