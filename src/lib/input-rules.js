// Shared input rules for people/admission data. Isomorphic (no server
// imports): the browser form (instant inline errors) and the Zod schemas in
// lib/validation.js (the real gate) use the SAME functions, so the two never
// disagree. Allow-lists, not block-lists.

// Invisible characters that sneak in through copy-paste (zero-width, LRM/RLM,
// BOM, soft hyphen, word joiner) are silently removed. Bidi OVERRIDES/isolates
// (U+202A–202E, U+2066–2069, "Trojan source" spoofing) are NOT removed: they
// fail every allow-list below, so the input is rejected and staff see it.
const INVISIBLE = /[­​-‏⁠-⁤﻿]/g;
// Control characters (C0 except \n, C1). Tabs are turned into spaces first.
const CONTROL = /[\u0000-\u0009\u000B-\u001F\u007F-\u009F]/;
const BN_DIGITS = "০১২৩৪৫৬৭৮৯";

// Normalise text the same way everywhere: Unicode NFC, invisible chars removed,
// tabs → spaces, CRLF → LF, repeated spaces collapsed, trimmed.
export function cleanText(v, { multiline = false } = {}) {
  let s = String(v ?? "").normalize("NFC").replace(INVISIBLE, "").replace(/\t/g, " ").replace(/\r\n?/g, "\n");
  if (!multiline) s = s.replace(/\n/g, " ");
  s = s.replace(/[  ]{2,}/g, " ").replace(/\n{3,}/g, "\n\n");
  return s.split("\n").map((l) => l.trim()).join("\n").trim();
}
export const hasControlChars = (s) => CONTROL.test(s);

// Bangla digits → ASCII, then keep only digits (and a leading +).
export const toAsciiDigits = (v) => String(v ?? "").replace(/[০-৯]/g, (d) => String(BN_DIGITS.indexOf(d)));
export const digitsOnly = (v) => toAsciiDigits(v).replace(/[\s\-().]/g, "");

// ── Patterns (Unicode-aware, so Bangla names/addresses are fine) ──────────
// Person name: letters (any script) + combining marks, single spaces, . ' -
export const NAME_RE = /^[\p{L}\p{M}](?:[\p{L}\p{M}.'\- ]*[\p{L}\p{M}.])?$/u;
// Occupation / school: letters, digits, spaces and . , ' & ( ) / -
export const ORG_RE = /^[\p{L}\p{M}\p{N}](?:[\p{L}\p{M}\p{N} .,'&()/\-]*[\p{L}\p{M}\p{N}.)])?$/u;
// Address: letters, digits, spaces, newlines and . , ' # & ( ) / : -  (no < > " ` { } ; = etc.)
export const ADDRESS_RE = /^[\p{L}\p{M}\p{N}][\p{L}\p{M}\p{N} \n.,'#&()/:\-]*$/u;
// A URL or scheme inside free text (http://, file:///, javascript:, data:, //host).
export const URL_LIKE_RE = /(?:^|[\s(])(?:[a-z][a-z0-9+.\-]*:\/\/|\/\/[a-z0-9]|(?:javascript|vbscript|data|file):)/i;
// Bangladesh mobile: 01[3-9] + 8 digits, optional +88/88 prefix.
export const BD_MOBILE_RE = /^(?:\+?88)?(01[3-9]\d{8})$/;
// Smart-card NID 10 digits, old NID 13, old NID with birth year 17.
export const NID_RE = /^(?:\d{10}|\d{13}|\d{17})$/;
// Birth registration number: 17 digits.
export const BIRTH_REG_RE = /^\d{17}$/;
export const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
export const RELIGIONS = ["ISLAM", "HINDU", "BUDDHIST", "CHRISTIAN", "OTHERS"];
// bcrypt only reads the first 72 bytes of a password; longer ones would be silently cut.
export const PASSWORD_MAX_BYTES = 72;
export const passwordBytes = (v) => new TextEncoder().encode(String(v ?? "")).length;
export const MIN_AGE = 2;
export const MAX_AGE = 70;

// Returns "" if valid, otherwise a human message. `v` is the raw input.
export const rules = {
  name(v, who = "name") {
    const s = cleanText(v);
    if (s.length < 2) return `Enter the ${who}`;
    if (s.length > 100) return "Keep it under 100 characters";
    return NAME_RE.test(s) ? "" : "Use letters only (spaces, dot, apostrophe and hyphen are fine)";
  },
  mobile(v) {
    const d = digitsOnly(v);
    if (!d) return "Enter a mobile number";
    return BD_MOBILE_RE.test(d) ? "" : "Enter a Bangladeshi mobile number like 01712345678";
  },
  optionalMobile(v) { return digitsOnly(v) ? rules.mobile(v) : ""; },
  nid(v) {
    const d = digitsOnly(v);
    if (!d) return "Enter the NID number";
    return NID_RE.test(d) ? "" : "NID must be 10, 13 or 17 digits";
  },
  birthReg(v) {
    const d = digitsOnly(v);
    if (!d) return "Enter the birth registration number";
    return BIRTH_REG_RE.test(d) ? "" : "Birth registration number must be 17 digits";
  },
  org(v, what = "this field", max = 100) {
    const s = cleanText(v);
    if (s.length < 2) return `Enter ${what}`;
    if (s.length > max) return `Keep it under ${max} characters`;
    return ORG_RE.test(s) ? "" : "Use letters, numbers and simple punctuation only";
  },
  address(v) {
    const s = cleanText(v, { multiline: true });
    if (s.length < 5) return "Enter the full address";
    if (s.length > 500) return "Keep the address under 500 characters";
    if (!ADDRESS_RE.test(s)) return "Address can use letters, numbers and , . / # - : ( ) only";
    // ":" and "/" are fine in an address ("Road: 5", "House 12/A"), but not as a link or file path.
    return URL_LIKE_RE.test(s) ? "Enter a postal address, not a web link" : "";
  },
  email(v) {
    const s = String(v ?? "").trim().toLowerCase();
    if (!s) return "Enter an email address";
    if (s.length > 254) return "Email is too long";
    // local part: no leading, trailing or doubled dots (the server's email check refuses those too)
    return /^[a-z0-9_%+\-]+(?:\.[a-z0-9_%+\-]+)*@[a-z0-9](?:[a-z0-9\-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9\-]*[a-z0-9])?)*\.[a-z]{2,}$/.test(s) ? "" : "Enter a valid email address";
  },
  dob(day, month, year, now = new Date()) {
    if (!day || !month || !year) return "Select the full date of birth";
    const d = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)));
    if (d.getUTCDate() !== Number(day) || d.getUTCMonth() !== Number(month) - 1) return "That date doesn't exist";
    if (d > now) return "Date of birth can't be in the future";
    const age = ageOn(d, now);
    if (age < MIN_AGE || age > MAX_AGE) return `Age must be between ${MIN_AGE} and ${MAX_AGE}`;
    return "";
  },
};

export function ageOn(dob, now = new Date()) {
  let age = now.getUTCFullYear() - dob.getUTCFullYear();
  if (now.getUTCMonth() < dob.getUTCMonth() || (now.getUTCMonth() === dob.getUTCMonth() && now.getUTCDate() < dob.getUTCDate())) age -= 1;
  return age;
}

// Canonical stored form of a valid BD mobile: 01XXXXXXXXX.
export const normalizeMobile = (v) => digitsOnly(v).match(BD_MOBILE_RE)?.[1] ?? "";
