import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";

// __Host- prefix (production only — requires HTTPS) forces the browser to
// enforce Secure + Path=/ + no Domain on its own. A compromised subdomain
// cannot plant a cookie that overrides ours.
const COOKIE_NAME = process.env.NODE_ENV === "production" ? "__Host-oss-token" : "oss-token";
const ISSUER = "online-skating-school";
const AUDIENCE = "oss-dashboard";
export const SESSION_SECONDS = 10 * 60; // 10-minute sessions; client uses this value too

function getSecret() {
  const value = process.env.JWT_SECRET;
  if (!value) {
    if (process.env.NODE_ENV === "production") throw new Error("JWT_SECRET is required in production");
    return new TextEncoder().encode("dev-only-secret-change-this-before-production-please");
  }
  if (value.length < 32 && process.env.NODE_ENV === "production") {
    throw new Error("JWT_SECRET must be at least 32 characters in production");
  }
  return new TextEncoder().encode(value);
}

async function sessionPayload(payload) {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setIssuer(ISSUER)
    .setAudience(AUDIENCE)
    .setExpirationTime(`${SESSION_SECONDS}s`)
    .setIssuedAt()
    .setJti(crypto.randomUUID())
    .sign(getSecret());
}

// Build the session JWT for a user row. `sv` ties the token to the user's
// current sessionVersion so it can be revoked server-side.
export async function signToken(user) {
  return sessionPayload({ id: user.id, email: user.email, role: user.role, name: user.name, sv: user.sessionVersion ?? 0 });
}

export async function verifyToken(token) {
  try {
    const { payload } = await jwtVerify(token, getSecret(), { issuer: ISSUER, audience: AUDIENCE });
    return payload;
  } catch {
    return null;
  }
}

function isSecureRequest(request) {
  if (!request) return process.env.NODE_ENV === "production";
  const proto = request.headers.get("x-forwarded-proto");
  if (proto) return proto.split(",")[0].trim() === "https";
  try { return new URL(request.url).protocol === "https:"; } catch { return false; }
}

const COOKIE_OPTS = (request, extra = {}) => ({
  httpOnly: true,
  secure: isSecureRequest(request),
  // "strict" never sends the cookie on any cross-site request — not even a
  // top-level GET from an external link. Safe for a closed management app.
  sameSite: "strict",
  path: "/",
  // No `domain` attribute: scoped to the exact host only.
  ...extra,
});

export async function setAuthCookie(token, request) {
  const store = await cookies();
  store.set(COOKIE_NAME, token, COOKIE_OPTS(request, { maxAge: SESSION_SECONDS }));
}

export async function removeAuthCookie(request) {
  const store = await cookies();
  store.set(COOKIE_NAME, "", COOKIE_OPTS(request, { maxAge: 0 }));
}

export async function getSession() {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  return token ? verifyToken(token) : null;
}

export function unauthorizedResponse() { return Response.json({ error: "Unauthorized" }, { status: 401, headers: { "Cache-Control": "no-store" } }); }
export function forbiddenResponse() { return Response.json({ error: "Forbidden" }, { status: 403, headers: { "Cache-Control": "no-store" } }); }

export function json(data, status = 200, extraHeaders = {}) {
  return Response.json(data, { status, headers: { "Cache-Control": "no-store", ...extraHeaders } });
}
