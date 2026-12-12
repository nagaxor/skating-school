import { db } from "@/lib/db";

// Best-effort client IP. On Vercel `x-real-ip` is set by the platform and
// can't be spoofed by the client; the first x-forwarded-for hop is the
// fallback for other proxies. Locally neither exists.
// A whole-number query parameter, clamped to [min, max]; anything else (NaN, "abc", "1e9") gives `fallback`.
export function intParam(value, fallback, min, max) {
  const n = Number.parseInt(value ?? "", 10);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
}

export function clientIp(request) {
  const real = request.headers.get("x-real-ip")?.trim();
  if (real) return real.slice(0, 64);
  const fwd = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return (fwd || "local").slice(0, 64);
}

// Writes an audit entry. Never throws: auditing must not break the action
// it records, so a failure is logged and swallowed.
export async function audit({ actorId = null, action, target = null, meta = null, request = null }) {
  try {
    await db.auditLog.create({
      data: {
        actorId,
        action: String(action).slice(0, 80),
        target: target == null ? null : String(target).slice(0, 200),
        meta: meta ?? undefined,
        ip: request ? clientIp(request) : null,
      },
    });
  } catch (err) {
    console.error("audit: failed to write", action, err);
  }
}

// Login lockout policy (persistent, so it works across serverless instances).
export const LOCKOUT = { maxFailures: 5, minutes: 15 };

export function initialsOf(name) {
  return String(name || "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0])
    .join("")
    .toUpperCase();
}

// Read a JSON request body with a hard size cap (default 600 KB: enough for the
// admission form with its ≤300 KB photo). Rejects non-JSON content types.
// Returns { data } or { error, status } so routes can answer 413/415/400.
export async function readJsonBody(request, maxBytes = 600 * 1024) {
  const type = request.headers.get("content-type") || "";
  if (!/^application\/json\b/i.test(type)) return { error: "Send the form as JSON", status: 415 };
  const declared = Number(request.headers.get("content-length") || 0);
  if (declared > maxBytes) return { error: "The form is too large", status: 413 };
  let text;
  try { text = await request.text(); } catch { return { error: "Could not read the form", status: 400 }; }
  if (new TextEncoder().encode(text).length > maxBytes) return { error: "The form is too large", status: 413 };
  try {
    const data = JSON.parse(text);
    if (!data || typeof data !== "object" || Array.isArray(data)) return { error: "Invalid form data", status: 400 };
    return { data };
  } catch { return { error: "Invalid form data", status: 400 }; }
}

// Zod issues → { field: firstMessage } (only the field path, never echoes the input back).
export function fieldErrors(zodError) {
  const out = {};
  for (const i of zodError.issues) {
    const key = i.path.join(".") || "_";
    if (!out[key]) out[key] = i.message;
  }
  return out;
}
