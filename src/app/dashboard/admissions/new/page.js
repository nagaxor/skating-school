"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { can } from "@/lib/rbac";
import { Icon } from "@/components/Icons";
import { PageHeader, cx } from "@/components/ui";
import AdmissionForm from "@/components/AdmissionForm";

// Full admission from the dashboard. Access: "admissions.create" (lib/rbac.js).
// ?guardian=<userId> (Guardians page → New admission) pre-selects that guardian; the server still checks it.
export default function NewAdmissionPage() {
  return <Suspense fallback={null}><NewAdmission /></Suspense>;
}

function NewAdmission() {
  const { user } = useAuth();
  const guardianParam = useSearchParams().get("guardian") || "";
  const canLinkGuardian = can(user.role, "guardians.manage");
  const preset = canLinkGuardian ? guardianParam : "";
  return (
    <div className="space-y-5">
      <PageHeader title="New admission" subtitle="Admit a student, give the parents portal access and print the QR attendance card."
        actions={<Link href={preset ? "/dashboard/guardians" : "/dashboard/students"} className={cx.btnSecondary}><Icon.ArrowLeft width={15} height={15} /> {preset ? "Guardians" : "Students"}</Link>} />
      <AdmissionForm mode="staff" canLinkGuardian={canLinkGuardian} branchFixed={!can(user.role, "students.move_branch")} presetGuardianId={preset} />
    </div>
  );
}
