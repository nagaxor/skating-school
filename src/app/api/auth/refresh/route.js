import { db } from "@/lib/db";
import { getAuthContext, assertSameOrigin } from "@/lib/access";
import { signToken, setAuthCookie, json } from "@/lib/auth";

// Silently extend a valid session. Called by the client-side session manager
// every 5 minutes when the user is active, and when the user clicks
// "Stay signed in" on the idle warning. Rejects if the token is already
// expired, the account is deactivated, or sessionVersion has been bumped
// (password change / sign out everywhere).
export async function POST(request) {
  if (!assertSameOrigin(request)) return json({ error: "Invalid origin" }, 403);
  const ctx = await getAuthContext();
  if (!ctx) return json({ error: "Unauthorized" }, 401);

  // Re-read the full user row so the new token reflects the latest role,
  // sessionVersion and active flag — not stale data from the old token.
  const user = await db.user.findUnique({ where: { id: ctx.user.id } });
  if (!user?.active) return json({ error: "Account deactivated" }, 401);

  await setAuthCookie(await signToken(user), request);
  return json({ ok: true });
}
