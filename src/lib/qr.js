import crypto from "node:crypto";
import { db } from "@/lib/db";
import { SITE_URL } from "@/lib/seo";

// Student attendance QR codes.
// The QR encodes a LINK: <site>/scan/<token>. A phone's normal camera app
// can open it (plain text made phone cameras say "no usable data found").
// The token is a random, unguessable secret stored on the student row. It is
// NOT the student id, and rotating it instantly cancels a lost card.
// Older printed cards that encode "OSS1:<token>" are still accepted.
export const QR_PREFIX = "OSS1:";
export const SCAN_PATH = "/scan/";
const TOKEN_RE = /^[A-Za-z0-9_-]{24}$/;

export const newToken = () => crypto.randomBytes(18).toString("base64url"); // 24 chars, 144 bits

export const qrPayload = (token) => `${SITE_URL}${SCAN_PATH}${token}`;

// Accepts the raw scanned text; returns the token or null for anything that isn't ours.
export function parseQr(text) {
  const t = String(text || "").trim();
  let token = null;
  if (t.startsWith(QR_PREFIX)) token = t.slice(QR_PREFIX.length);
  else if (TOKEN_RE.test(t)) token = t; // bare token (from /scan/<token> page)
  else {
    // Any URL whose path is /scan/<token> (host may differ: local vs production).
    try {
      const m = new URL(t).pathname.match(/^\/scan\/([A-Za-z0-9_-]{24})\/?$/);
      if (m) token = m[1];
    } catch {}
  }
  return token && TOKEN_RE.test(token) ? token : null;
}

// Give every listed student a token (only those missing one).
export async function ensureTokens(students) {
  const missing = students.filter((s) => !s.qrToken);
  for (const s of missing) {
    for (let i = 0; i < 3; i++) {
      try {
        const token = newToken();
        await db.student.update({ where: { id: s.id }, data: { qrToken: token, qrIssuedAt: new Date() } });
        s.qrToken = token;
        break;
      } catch (err) {
        if (err.code !== "P2002") throw err; // collision is astronomically unlikely; retry anyway
      }
    }
  }
  return students;
}

// Today's date in Bangladesh, as a UTC-midnight Date (how attendance dates are stored).
export function todayDhaka(now = new Date()) {
  const ymd = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
  const [y, m, d] = ymd.split("-").map(Number);
  return { ymd, date: new Date(Date.UTC(y, m - 1, d)) };
}
