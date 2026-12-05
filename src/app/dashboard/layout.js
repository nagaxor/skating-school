import { db } from "@/lib/db";
import { redirect } from "next/navigation";
import { getAuthContext } from "@/lib/access";
import { AuthProvider } from "@/lib/auth-context";
import DashboardShell from "@/components/DashboardShell";

// Private app area: never indexed.
export const metadata = { title: "Dashboard", robots: { index: false, follow: false } };

export default async function DashboardLayout({ children }) {
  // getAuthContext is wrapped in React.cache() — this call and any subsequent
  // call in the same render tree share one DB round-trip.
  const ctx = await getAuthContext();
  if (!ctx) redirect("/login");

  // ctx.user already has id/name/email/role/avatar/phone/lastLoginAt/instructor/student
  // from the cache()'d query above — no second db.user.findUnique needed.
  const { user: u } = ctx;
  const clubId = u.instructor?.clubId || u.student?.clubId || null;
  const club = clubId ? await db.club.findUnique({ where: { id: clubId }, select: { id: true, name: true } }) : null;

  const serializedUser = {
    id: u.id, name: u.name, email: u.email, role: u.role, avatar: u.avatar, phone: u.phone,
    lastLoginAt: u.lastLoginAt?.toISOString() || null,
    club: club?.name || "All Clubs",
    clubId: club?.id || null,
  };

  return (
    <AuthProvider initialUser={serializedUser}>
      <DashboardShell user={serializedUser}>{children}</DashboardShell>
    </AuthProvider>
  );
}
