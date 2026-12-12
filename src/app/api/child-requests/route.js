import { db } from "@/lib/db";
import { json } from "@/lib/auth";
import { getAuthContext, assertSameOrigin, requirePermission } from "@/lib/access";
import { childRequestSchema, idSchema } from "@/lib/validation";
import { audit, readJsonBody, fieldErrors } from "@/lib/security";
import { rateLimit } from "@/lib/rate-limit";
import { parseDob } from "@/lib/admission";

// Guardian portal: "add another child" requests (perm portal.add_child, guardians only).
// A request is only a proposal: it creates no student and no GuardianLink, so it grants no access to anything.
// An admin decides in ./review. Every query here is pinned to the signed-in guardian (guardianId comes from the
// session, never from the body), so another guardian's request id behaves exactly like one that doesn't exist (404).

const MAX_PENDING = 5;

async function guard(request, mutating) {
  if (mutating && !assertSameOrigin(request)) return { res: json({ error: "Invalid origin" }, 403) };
  const ctx = await getAuthContext();
  const denied = requirePermission(ctx, "portal.add_child");
  return denied ? { res: denied } : { ctx };
}

export async function GET(request) {
  const { ctx, res } = await guard(request, false);
  if (res) return res;
  // The guardian's own requests, without the stored form (NIDs etc.): the list only needs the status.
  const rows = await db.childRequest.findMany({
    where: { guardianId: ctx.user.id },
    orderBy: { createdAt: "desc" },
    take: 20,
    select: { id: true, name: true, status: true, relation: true, note: true, studentId: true, createdAt: true, decidedAt: true, club: { select: { name: true } } },
  });
  return json(rows.map(({ club, ...r }) => ({ ...r, club: club?.name || "" })));
}

export async function POST(request) {
  const { ctx, res } = await guard(request, true);
  if (res) return res;

  const body = await readJsonBody(request, 32 * 1024);
  if (body.error) return json({ error: body.error }, body.status);
  const parsed = childRequestSchema.safeParse(body.data);
  if (!parsed.success) return json({ error: "Please check the form for errors", fields: fieldErrors(parsed.error) }, 400);
  const data = { ...parsed.data };
  delete data.agree;

  const club = await db.club.findFirst({ where: { id: data.clubId, status: "active" }, select: { id: true } });
  if (!club) return json({ error: "Please select a valid branch", fields: { clubId: "Select a branch from the list" } }, 400);
  const { error } = parseDob(data.dob);
  if (error) return json({ error, fields: { dob: error } }, 400);

  // Counted on valid submissions only, so fixing typos never locks a parent out.
  const limit = rateLimit(`child-request:${ctx.user.id}`, 10, 60 * 60 * 1000);
  if (!limit.ok) return json({ error: "Too many requests. Try again later." }, 429, { "Retry-After": String(limit.retryAfter) });
  // The pending cap lives in the DB (the in-memory rate limit is per server instance).
  const pending = await db.childRequest.findMany({ where: { guardianId: ctx.user.id, status: "pending" }, select: { birthReg: true } });
  if (pending.some((p) => p.birthReg === data.birthReg)) return json({ error: "You've already sent a request for this child. It's waiting for the school office." }, 409);
  if (pending.length >= MAX_PENDING) return json({ error: `You already have ${MAX_PENDING} requests waiting. Please wait until the school office reviews them.` }, 429);
  // Whether this birth registration number already belongs to a student is deliberately NOT checked here:
  // answering that would let any guardian probe other families' numbers. The admin sees it when reviewing.

  const row = await db.childRequest.create({
    data: { guardianId: ctx.user.id, name: data.name, birthReg: data.birthReg, clubId: club.id, relation: data.relation, data },
    select: { id: true },
  });
  await audit({ actorId: ctx.user.id, action: "child_request.submit", target: row.id, meta: { name: data.name }, request });
  return json({ id: row.id }, 201);
}

// Withdraw a request that is still pending.
export async function DELETE(request) {
  const { ctx, res } = await guard(request, true);
  if (res) return res;
  const id = new URL(request.url).searchParams.get("id");
  if (!idSchema.safeParse(id).success) return json({ error: "Invalid id" }, 400);
  const removed = await db.childRequest.deleteMany({ where: { id, guardianId: ctx.user.id, status: "pending" } });
  if (!removed.count) return json({ error: "Request not found or already reviewed" }, 404);
  await audit({ actorId: ctx.user.id, action: "child_request.cancel", target: id, request });
  return json({ success: true });
}
