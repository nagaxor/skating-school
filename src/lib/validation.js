import { z } from "zod";
import { rules, cleanText, digitsOnly, normalizeMobile, BLOOD_GROUPS } from "@/lib/input-rules";

export const emailSchema = z.string().trim().toLowerCase().email().max(254);
// Policy for any NEW password (account creation, admission, password change).
export const passwordSchema = z.string().min(8, "Use at least 8 characters").max(128)
  .refine((v) => /[A-Za-z]/.test(v) && /\d/.test(v), "Use at least one letter and one number");
// Login must accept any existing password, so it is not policy-checked.
const loginPasswordSchema = z.string().min(1).max(128);
export const PASSWORD_HINT = "At least 8 characters, with a letter and a number";
export const isStrongPassword = (v) => typeof v === "string" && v.length >= 8 && v.length <= 128 && /[A-Za-z]/.test(v) && /\d/.test(v);
// Only real raster images as base64 data URLs (no SVG: it can carry script).
export const photoDataUrlSchema = z.string().max(400_000)
  .regex(/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/, "Photo must be a PNG, JPEG or WebP image")
  .refine(photoBytesMatch, "The photo file is damaged or isn't the image type it claims to be");
// Magic-byte check: the decoded data must start with the signature of the
// declared type (stops polyglots / renamed files) and be ≤ 300 KB.
function photoBytesMatch(v) {
  const [, type, b64] = v.match(/^data:image\/(png|jpeg|webp);base64,(.*)$/) || [];
  if (!b64 || b64.length % 4 !== 0) return false;
  let head;
  try { head = atob(b64.slice(0, 24)); } catch { return false; }
  if ((b64.length * 3) / 4 > 300 * 1024) return false;
  const bytes = [...head].map((ch) => ch.charCodeAt(0));
  const starts = (sig, at = 0) => sig.every((b, i) => bytes[at + i] === b);
  if (type === "png") return starts([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  if (type === "jpeg") return starts([0xff, 0xd8, 0xff]);
  return starts([0x52, 0x49, 0x46, 0x46]) && starts([0x57, 0x45, 0x42, 0x50], 8); // RIFF....WEBP
}
export const idSchema = z.string().trim().min(1).max(100);
export const programSchema = z.enum(["Beginner", "Intermediate", "Advanced"]);
export const paymentMethodSchema = z.enum(["cash", "bkash", "nagad", "rocket", "bank_transfer"]);
export const paymentTypeSchema = z.enum(["monthly_fee", "admission_fee", "equipment", "event_fee"]);

export const loginSchema = z.object({ email: emailSchema, password: loginPasswordSchema });
export const studentCreateSchema = z.object({
  name: z.string().trim().min(2).max(100), email: emailSchema, password: passwordSchema,
  phone: z.string().trim().max(30).optional().or(z.literal("")),
  age: z.coerce.number().int().min(3).max(100).nullable().optional(),
  guardian: z.string().trim().min(2).max(100), program: programSchema.optional(), clubId: idSchema.nullable().optional(),
});
export const instructorCreateSchema = z.object({
  name: z.string().trim().min(2).max(100), email: emailSchema, password: passwordSchema,
  phone: z.string().trim().max(30).optional().or(z.literal("")),
  specialization: z.string().trim().max(100).optional().or(z.literal("")), clubId: idSchema.nullable().optional(),
});
export const paymentCreateSchema = z.object({
  studentId: idSchema, amount: z.coerce.number().int().positive().max(10000000),
  method: paymentMethodSchema.default("cash"), type: paymentTypeSchema.default("monthly_fee"),
  month: z.string().trim().min(1).max(40),
});
export const attendanceCreateSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  records: z.array(z.object({ studentId: idSchema, status: z.enum(["present", "absent"]) })).max(1000),
});
export const noticeCreateSchema = z.object({
  title: z.string().trim().min(2).max(160), body: z.string().trim().min(2).max(5000),
  audience: z.string().trim().min(1).max(120).default("All"), urgent: z.boolean().default(false),
});
export const scheduleCreateSchema = z.object({
  day: z.enum(["Saturday", "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday"]),
  time: z.string().trim().min(3).max(60), program: programSchema,
  clubId: idSchema, instructorId: idSchema,
});
export const passwordChangeSchema = z.object({ currentPassword: loginPasswordSchema, newPassword: passwordSchema });
export const studentUpdateSchema = z.object({
  id: idSchema,
  name: z.string().trim().min(2).max(100).optional(),
  phone: z.string().trim().max(30).optional().or(z.literal("")),
  age: z.coerce.number().int().min(3).max(100).nullable().optional(),
  guardian: z.string().trim().min(2).max(100).optional(),
  program: programSchema.optional(),
  clubId: idSchema.nullable().optional(),
});
export const userStatusSchema = z.object({ userId: idSchema, active: z.boolean() });
export const adminPasswordResetSchema = z.object({ userId: idSchema, password: passwordSchema });
export const clubCreateSchema = z.object({
  name: z.string().trim().min(2).max(100),
  location: z.string().trim().min(2).max(150),
});
export const clubUpdateSchema = z.object({
  id: idSchema,
  name: z.string().trim().min(2).max(100).optional(),
  location: z.string().trim().min(2).max(150).optional(),
  status: z.enum(["active", "inactive"]).optional(),
});
export const roleChangeSchema = z.object({
  userId: idSchema,
  role: z.enum(["admin", "instructor"]),
});
export const instructorUpdateSchema = z.object({
  id: idSchema,
  name: z.string().trim().min(2).max(100).optional(),
  phone: z.string().trim().max(30).optional().or(z.literal("")),
  specialization: z.string().trim().max(100).optional().or(z.literal("")),
  clubId: idSchema.nullable().optional(),
});

// Full admission form (public + staff). Every text field is normalised
// (cleanText: NFC, invisible/bidi chars removed, spaces collapsed) and then
// checked against an ALLOW-list from lib/input-rules.js, the same rules the
// browser form shows inline. Numbers (mobile, NID, birth reg) are stored digits-only.
const ruleField = (check, { multiline = false } = {}) =>
  z.string().max(2000).transform((v) => cleanText(v, { multiline })).superRefine((v, c) => {
    const m = check(v); if (m) c.addIssue({ code: "custom", message: m });
  });
const nameField = (who) => ruleField((v) => rules.name(v, who));
const orgField = (what, max) => ruleField((v) => rules.org(v, what, max));
const addressField = ruleField(rules.address, { multiline: true });
const mobileField = z.string().max(30).superRefine((v, c) => { const m = rules.mobile(v); if (m) c.addIssue({ code: "custom", message: m }); }).transform(normalizeMobile);
const optionalMobileField = z.string().max(30).optional().or(z.literal(""))
  .superRefine((v, c) => { const m = rules.optionalMobile(v || ""); if (m) c.addIssue({ code: "custom", message: m }); })
  .transform((v) => (v ? normalizeMobile(v) : ""));
const digitsField = (check) => z.string().max(40).superRefine((v, c) => { const m = check(v); if (m) c.addIssue({ code: "custom", message: m }); }).transform(digitsOnly);
const dobSchema = z.object({
  day: z.string().regex(/^(0[1-9]|[12][0-9]|3[01])$/),
  month: z.string().regex(/^(0[1-9]|1[0-2])$/),
  year: z.string().regex(/^(19|20)\d{2}$/),
}).superRefine((d, c) => { const m = rules.dob(d.day, d.month, d.year); if (m) c.addIssue({ code: "custom", message: m }); });
export const personNameSchema = nameField("name");
export const bdMobileSchema = mobileField;

export const admissionSchema = z.object({
  name: nameField("student's full name"),
  email: emailSchema.refine((v) => !rules.email(v), "Enter a valid email address"),
  password: passwordSchema,
  mobile: mobileField,
  clubId: idSchema.nullable().optional(),

  presentAddress: addressField,
  sameAsPresent: z.boolean().optional(),
  permanentAddress: addressField,

  fatherName: nameField("father's name"),
  fatherNid: digitsField(rules.nid),
  fatherOccupation: orgField("the occupation", 100),
  fatherOccupationType: z.enum(["Govt.", "Non Govt.", "Others"]),
  fatherMobile: mobileField,

  motherName: nameField("mother's name"),
  motherNid: digitsField(rules.nid),
  motherOccupation: orgField("the occupation", 100),
  motherOccupationType: z.enum(["Govt.", "Non Govt.", "Others"]),
  motherMobile: mobileField,

  dob: dobSchema,
  birthReg: digitsField(rules.birthReg),
  bloodGroup: z.enum(BLOOD_GROUPS),
  presentSchool: orgField("the school name", 150),
  religion: z.enum(["ISLAM", "HINDU", "CHRISTIAN"]),
  gender: z.enum(["MALE", "FEMALE"]),

  shift: z.enum(["MORNING", "DAY"]),
  program: programSchema.optional(),
  photo: photoDataUrlSchema,

  agree: z.literal(true, { errorMap: () => ({ message: "You must confirm the information is correct" }) }),
}).strict();
// Guardian portal
const relationSchema = z.enum(["Father", "Mother", "Guardian"]);
export const guardianCreateSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: emailSchema,
  phone: z.string().trim().max(30).optional().or(z.literal("")),
  password: passwordSchema,
  children: z.array(z.object({ studentId: idSchema, relation: relationSchema.default("Guardian") })).max(20).default([]),
});
export const guardianLinkSchema = z.object({
  guardianId: idSchema,
  link: z.object({ studentId: idSchema, relation: relationSchema.default("Guardian") }).optional(),
  unlink: idSchema.optional(),
}).refine((v) => !!v.link !== !!v.unlink, "Provide exactly one of link or unlink");

// Staff admission (dashboard): same student fields as the public form, but no
// student login, an optional photo, and a choice for the guardian portal.
export const staffAdmissionSchema = admissionSchema
  .omit({ email: true, password: true, agree: true, photo: true })
  .extend({
    photo: photoDataUrlSchema.optional().or(z.literal("")),
    guardianAccount: z.discriminatedUnion("mode", [
      z.object({ mode: z.literal("none") }).strict(),
      z.object({ mode: z.literal("new"), name: nameField("guardian's name"), email: emailSchema.refine((v) => !rules.email(v), "Enter a valid email address"), phone: optionalMobileField, password: passwordSchema, relation: relationSchema }).strict(),
      z.object({ mode: z.literal("existing"), guardianId: idSchema, relation: relationSchema }).strict(),
    ]),
  });
