"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";

const IDLE_MS    = 10 * 60 * 1000;  // sign out after 10 min idle
const WARN_MS    = 9  * 60 * 1000;  // show warning at 9 min idle
const REFRESH_MS = 5  * 60 * 1000;  // silently refresh token every 5 min of active use
const CHECK_MS   = 10 * 1000;       // poll idle state every 10 s

const ACTIVITY = ["mousemove", "keydown", "pointerdown", "scroll", "touchstart"];

const AuthContext = createContext(null);

export function AuthProvider({ children, initialUser }) {
  const [user, setUser]       = useState(initialUser || null);
  const [warning, setWarning] = useState(false);  // idle warning visible?
  const [secsLeft, setSecsLeft] = useState(60);   // countdown shown in warning

  const lastActivity = useRef(Date.now());
  const countdownRef = useRef(null);

  // ── Core logout ──────────────────────────────────────────────────────────
  const logout = useCallback(async (reason = "manual") => {
    try { await fetch("/api/auth", { method: "DELETE", credentials: "same-origin" }); } catch {}
    setUser(null);
    setWarning(false);
    const url = reason === "idle" ? "/login?reason=idle" : "/login";
    window.location.replace(url);
  }, []);

  // ── Silent token refresh ─────────────────────────────────────────────────
  const refreshToken = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/refresh", { method: "POST", credentials: "same-origin" });
      if (!res.ok) await logout("revoked"); // account deactivated or session revoked
    } catch {}
  }, [logout]);

  // ── "Stay signed in" from warning modal ──────────────────────────────────
  const extendSession = useCallback(async () => {
    clearInterval(countdownRef.current);
    setWarning(false);
    lastActivity.current = Date.now();
    await refreshToken();
  }, [refreshToken]);

  // ── Activity tracking ─────────────────────────────────────────────────────
  useEffect(() => {
    if (!user) return;
    const touch = () => { lastActivity.current = Date.now(); };
    ACTIVITY.forEach(e => window.addEventListener(e, touch, { passive: true }));
    return () => ACTIVITY.forEach(e => window.removeEventListener(e, touch));
  }, [user]);

  // ── Idle check loop ───────────────────────────────────────────────────────
  useEffect(() => {
    if (!user) return;
    const id = setInterval(() => {
      const idle = Date.now() - lastActivity.current;
      if (idle >= IDLE_MS)   { clearInterval(id); logout("idle"); }
      else if (idle >= WARN_MS && !warning) setWarning(true);
      else if (idle < WARN_MS && warning)  setWarning(false);
    }, CHECK_MS);
    return () => clearInterval(id);
  }, [user, warning, logout]);

  // ── Silent periodic refresh (keeps token alive while user is active) ──────
  useEffect(() => {
    if (!user) return;
    const id = setInterval(() => {
      const idle = Date.now() - lastActivity.current;
      if (idle < WARN_MS) refreshToken(); // only while actively using the app
    }, REFRESH_MS);
    return () => clearInterval(id);
  }, [user, refreshToken]);

  // ── Countdown timer shown inside the warning modal ────────────────────────
  useEffect(() => {
    if (!warning) { clearInterval(countdownRef.current); setSecsLeft(60); return; }
    setSecsLeft(60);
    countdownRef.current = setInterval(() => {
      setSecsLeft(s => {
        if (s <= 1) { clearInterval(countdownRef.current); logout("idle"); return 0; }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(countdownRef.current);
  }, [warning, logout]);

  return (
    <AuthContext.Provider value={{ user, setUser, logout }}>
      {children}
      {user && warning && <IdleWarning secsLeft={secsLeft} onExtend={extendSession} onLogout={() => logout("manual")} />}
    </AuthContext.Provider>
  );
}

// ── Idle warning overlay ──────────────────────────────────────────────────────
function IdleWarning({ secsLeft, onExtend, onLogout }) {
  const pct  = (secsLeft / 60) * 100;
  const r    = 28;
  const circ = 2 * Math.PI * r;
  const dash = (pct / 100) * circ;
  const urgent = secsLeft <= 10;

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4" role="alertdialog" aria-modal aria-labelledby="session-title" aria-describedby="session-desc">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-ink-950/70 backdrop-blur-sm" />

      {/* Card */}
      <div className="relative w-full max-w-sm rounded-2xl bg-white dark:bg-ink-900 ring-1 ring-ink-900/10 dark:ring-white/10 shadow-2xl shadow-black/40 overflow-hidden animate-scaleIn">
        {/* Top accent bar */}
        <div className={`h-1 w-full ${urgent ? "bg-red-500" : "bg-brand-600"} transition-colors duration-500`} />

        <div className="p-6">
          {/* Circular countdown */}
          <div className="flex justify-center mb-5">
            <div className="relative w-20 h-20">
              <svg className="w-20 h-20 -rotate-90" viewBox="0 0 72 72">
                <circle cx="36" cy="36" r={r} fill="none" stroke="currentColor" strokeWidth="4" className="text-ink-100 dark:text-ink-800" />
                <circle
                  cx="36" cy="36" r={r} fill="none" strokeWidth="4"
                  stroke={urgent ? "#ef4444" : "#1558C9"}
                  strokeLinecap="round"
                  strokeDasharray={circ}
                  strokeDashoffset={circ - dash}
                  style={{ transition: "stroke-dashoffset 1s linear, stroke 0.5s" }}
                />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center">
                <span className={`text-xl font-black tabular-nums ${urgent ? "text-red-500" : "text-ink-900 dark:text-white"} transition-colors`}>
                  {secsLeft}
                </span>
              </div>
            </div>
          </div>

          <h2 id="session-title" className="text-center text-[17px] font-bold text-ink-900 dark:text-white leading-snug">
            Still there?
          </h2>
          <p id="session-desc" className="text-center text-[13.5px] text-ink-500 dark:text-ink-400 mt-2 leading-relaxed">
            You&apos;ve been inactive for 9 minutes. You&apos;ll be signed out automatically in{" "}
            <span className={`font-semibold ${urgent ? "text-red-500" : "text-ink-700 dark:text-ink-200"}`}>
              {secsLeft} second{secsLeft !== 1 ? "s" : ""}
            </span>{" "}
            to protect your account.
          </p>

          <div className="mt-5 flex flex-col gap-2">
            <button
              onClick={onExtend}
              className="w-full h-10 rounded-xl bg-brand-600 text-white text-sm font-semibold hover:bg-brand-700 active:scale-[0.98] transition-all"
            >
              Stay signed in
            </button>
            <button
              onClick={onLogout}
              className="w-full h-10 rounded-xl text-ink-500 dark:text-ink-400 text-sm font-semibold hover:text-ink-700 dark:hover:text-white hover:bg-ink-50 dark:hover:bg-white/5 active:scale-[0.98] transition-all"
            >
              Sign out now
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
