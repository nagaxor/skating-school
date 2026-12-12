import { NextResponse } from "next/server";

// Must match lib/auth.js COOKIE_NAME exactly.
const COOKIE = process.env.NODE_ENV === "production" ? "__Host-oss-token" : "oss-token";
const IS_DEV = process.env.NODE_ENV !== "production";

// Public API endpoints that don't require a session cookie.
const PUBLIC_API = new Set([
  "POST /api/auth",
  "DELETE /api/auth",
  "GET /api/health",
  "POST /api/admission",
  "GET /api/clubs",
]);

// ── API rate limit (per client IP, fixed one-minute window) ───────────────
// A coarse flood guard in front of every /api route; the sensitive routes keep their own tighter
// limits (login, admission, QR scan, password change). Generous on purpose: many parents can share
// one mobile-carrier IP. In-memory, so it is per server instance (best effort on serverless).
// Ten times looser in development, so the security smoke test (hundreds of calls from one IP) runs.
const API_LIMITS = process.env.NODE_ENV === "production" ? { all: 600, write: 120 } : { all: 6000, write: 1200 }; // per minute per IP
const hits = new Map();
function overLimit(key, max) {
  const now = Date.now();
  let h = hits.get(key);
  if (!h || h.reset <= now) {
    if (hits.size > 20000) for (const [k, v] of hits) if (v.reset <= now) hits.delete(k);
    h = { n: 0, reset: now + 60_000 };
    hits.set(key, h);
  }
  h.n += 1;
  return h.n > max ? Math.ceil((h.reset - now) / 1000) : 0;
}
function clientIp(request) {
  return (request.headers.get("x-real-ip") || request.headers.get("x-forwarded-for")?.split(",")[0] || "local").trim().slice(0, 64);
}

function buildCsp(nonce) {
  return [
    "default-src 'self'",
    // nonce-based: each inline script must carry this nonce. unsafe-inline is
    // dropped; strict-dynamic trusts any script already trusted by a nonce,
    // so Next.js dynamic imports work without an explicit allowlist.
    `script-src 'nonce-${nonce}' 'strict-dynamic'${IS_DEV ? " 'unsafe-eval'" : ""}`,
    // Tailwind uses no inline styles at runtime (class-based), but Next.js
    // and some UI libraries inject <style> blocks, so unsafe-inline is kept
    // for style-src only. Style sheets can't steal httpOnly cookies.
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    `connect-src 'self'${IS_DEV ? " ws: wss:" : ""}`,
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "object-src 'none'",
    "manifest-src 'self'",
    "worker-src 'self'",
    ...(!IS_DEV ? ["upgrade-insecure-requests"] : []),
  ].join("; ");
}

export function middleware(request) {
  const { pathname } = request.nextUrl;

  // Generate a fresh cryptographically random nonce for every request.
  // btoa(randomUUID) gives a URL-safe base64 string; UUIDs are ASCII-only.
  const nonce = btoa(crypto.randomUUID());
  const csp   = buildCsp(nonce);

  // Thread the nonce into the server component tree so layout.js can apply
  // it to the inline theme-detection <script>.
  const reqHeaders = new Headers(request.headers);
  reqHeaders.set("x-nonce", nonce);

  // ── Auth gate ────────────────────────────────────────────────────────────
  const isApi  = pathname.startsWith("/api/");
  const isDash = pathname.startsWith("/dashboard");

  if (isApi) {
    const ip = clientIp(request);
    const write = !["GET", "HEAD", "OPTIONS"].includes(request.method);
    const wait = overLimit(`all:${ip}`, API_LIMITS.all) || (write ? overLimit(`write:${ip}`, API_LIMITS.write) : 0);
    if (wait) {
      const res = NextResponse.json({ error: "Too many requests. Please slow down." }, { status: 429 });
      res.headers.set("retry-after", String(wait));
      res.headers.set("cache-control", "no-store");
      res.headers.set("content-security-policy", csp);
      return res;
    }
  }

  if (isDash || isApi) {
    const key = `${request.method} ${pathname}`;
    if (!PUBLIC_API.has(key)) {
      const token = request.cookies.get(COOKIE)?.value;
      if (!token) {
        if (isApi) {
          const res = NextResponse.json({ error: "Unauthorized" }, { status: 401 });
          res.headers.set("content-security-policy", csp);
          return res;
        }
        const login = new URL("/login", request.url);
        login.searchParams.set("next", pathname);
        return NextResponse.redirect(login);
      }
    }
  }

  const response = NextResponse.next({ request: { headers: reqHeaders } });
  response.headers.set("content-security-policy", csp);
  return response;
}

export const config = {
  // Run on every route except Next.js internals and static assets.
  matcher: ["/((?!_next/static|_next/image|favicon\\.ico).*)"],
};
