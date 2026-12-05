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
