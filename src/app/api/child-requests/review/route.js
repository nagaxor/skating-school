import { db } from "@/lib/db";
import { json } from "@/lib/auth";
import { getAuthContext, assertSameOrigin, requirePermission } from "@/lib/access";
import { childRequestSchema, childRequestDecisionSchema } from "@/lib/validation";
import { audit, readJsonBody } from "@/lib/security";
import { createAdmission, parseDob } from "@/lib/admission";
import { qrPayload } from "@/lib/qr";

// Admin review of guardians' "add another child" requests (../route.js).
// Approving creates the student AND links it to the requesting guardian, which gives that guardian access to the
// child, so it needs guardians.manage like every other guardian link. The student, the link and the request's
// status change are one transaction, and the status change only applies while the request is still pending:
// two admins (or a double click) can't create the child twice, and a reviewed request can't be reviewed again.

async function guard(request, mutating) {
  if (mutating && !assertSameOrigin(request)) return { res: json({ error: "Invalid origin" }, 403) };
  const ctx = await getAuthContext();
  const denied = requirePermission(ctx, "guardians.manage");
  return denied ? { res: denied } : { ctx };
}

const include = {
  guardian: { select: { id: true, name: true, email: true, phone: true, active: true } },
  club: { select: { id: true, name: true } },
  decidedBy: { select: { name: true } },
};

export async function GET(request) {
  const { res } = await guard(request, false);
  if (res) return res;
  const [pending, recent] = await Promise.all([
    db.childRequest.findMany({ where: { status: "pending" }, orderBy: { createdAt: "asc" }, take: 500, include }),
    db.childRequest.findMany({ where: { status: { not: "pending" } }, orderBy: { decidedAt: "desc" }, take: 20, include }),
  ]);
  // Flag pending requests whose birth registration number already belongs to a student.
  const regs = [...new Set(pending.map((r) => r.birthReg))];
  const existing = regs.length
    ? await db.student.findMany({ where: { birthReg: { in: regs } }, select: { id: true, birthReg: true, user: { select: { name: true } } } })
    : [];
  const byReg = new Map(existing.map((s) => [s.birthReg, { id: s.id, name: s.user.name }]));
  const shape = (r) => ({
    id: r.id, status: r.status, name: r.name, relation: r.relation, note: r.note, studentId: r.studentId,
    createdAt: r.createdAt, decidedAt: r.decidedAt, decidedBy: r.decidedBy?.name || null,
    guardian: r.guardian, club: r.club,
    // The full form is only needed to review; decided requests don't send it.
    data: r.status === "pending" ? r.data : null,
    duplicate: r.status === "pending" ? byReg.get(r.birthReg) || null : null,
  });
  return json({ pending: pending.map(shape), recent: recent.map(shape) });
}

// PATCH { id, action: "approve", clubId?, program? } | { id, action: "reject", note? }
export async function PATCH(request) {
  const { ctx, res } = await guard(request, true);
  if (res) return res;
  const body = await readJsonBody(request, 8 * 1024);
  if (body.error) return json({ error: body.error }, body.status);
  const parsed = childRequestDecisionSchema.safeParse(body.data);
  if (!parsed.success) return json({ error: "Invalid request" }, 400);
  const d = parsed.data;

  const req = await db.childRequest.findUnique({ where: { id: d.id }, include: { guardian: { select: { email: true } } } });
  if (!req) return json({ error: "Request not found" }, 404);
  if (req.status !== "pending") return json({ error: "This request has already been reviewed" }, 409);
  const decided = { decidedById: ctx.user.id, decidedAt: new Date() };

  if (d.action === "reject") {
    const r = await db.childRequest.updateMany({ where: { id: req.id, status: "pending" }, data: { status: "rejected", note: d.note || null, ...decided } });
    if (!r.count) return json({ error: "This request has already been reviewed" }, 409);
    await audit({ actorId: ctx.user.id, action: "child_request.reject", target: req.id, meta: { name: req.name, guardian: req.guardian.email }, request });
    return json({ success: true });
  }

  // The stored form is checked again, with today's rules, before anything is created from it.
  const stored = req.data && typeof req.data === "object" && !Array.isArray(req.data) ? req.data : {};
  const check = childRequestSchema.safeParse({ ...stored, agree: true });
  if (!check.success) return json({ error: "This request's details are no longer valid. Reject it and ask the guardian to send a new one." }, 422);
  const data = { ...check.data, program: d.program || check.data.program };

  const club = await db.club.findFirst({ where: { id: d.clubId || data.clubId, status: "active" }, select: { id: true } });
  if (!club) return json({ error: "Choose an active branch for this child" }, 400);
  const { dob, error } = parseDob(data.dob);
  if (error) return json({ error }, 400);
  const dup = await db.student.findFirst({ where: { birthReg: data.birthReg }, select: { user: { select: { name: true } } } });
  if (dup) {
    return json({ error: `${dup.user.name} already has this birth registration number. If it's the same child, link them to this guardian with "Link child" and reject this request.` }, 409);
  }

  try {
    const { student } = await createAdmission(data, {
      clubId: club.id, dob,
      guardian: { existingId: req.guardianId, relation: data.relation },
      onCreated: async (tx, { student: s }) => {
        const r = await tx.childRequest.updateMany({ where: { id: req.id, status: "pending" }, data: { status: "approved", studentId: s.id, clubId: club.id, ...decided } });
        if (r.count !== 1) throw Object.assign(new Error("Already reviewed"), { code: "ALREADY_DECIDED" });
      },
    });
    await audit({ actorId: ctx.user.id, action: "child_request.approve", target: req.id, meta: { name: data.name, guardian: req.guardian.email, studentId: student.id }, request });
    return json({ studentId: student.id, qr: qrPayload(student.qrToken) });
  } catch (err) {
    if (err.code === "ALREADY_DECIDED") return json({ error: "This request has already been reviewed" }, 409);
    if (err.code === "GUARDIAN_NOT_FOUND") return json({ error: "The guardian's account is deactivated. Reactivate it first, or reject the request." }, 409);
    console.error("Approve child request", err);
    return json({ error: "Approval failed. Please try again." }, 500);
  }
}
