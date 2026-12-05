import { redirect } from "next/navigation";

// Target of the link printed in student QR cards. Phone camera → this URL →
// the authenticated scan page (middleware sends signed-out users to /login
// first and brings them back afterwards).
export const metadata = { robots: { index: false, follow: false } };

export default async function ScanLink({ params }) {
  const { token } = await params;
  const safe = /^[A-Za-z0-9_-]{24}$/.test(token) ? token : "invalid";
  redirect(`/dashboard/scan/${safe}`);
}
