"use client";

import Link from "next/link";
import { Icon } from "@/components/Icons";
import { PageHeader, cx } from "@/components/ui";
import AdmissionForm from "@/components/AdmissionForm";

// Guardian portal: ask to add another child. Access: "portal.add_child" (lib/rbac.js).
// Sending the form creates a request only; the child is added once an administrator approves it.
export default function AddChildPage() {
  return (
    <div className="space-y-5">
      <PageHeader title="Add another child" subtitle="Fill in your child's details. The school office checks the request, then the child appears under My Children."
        actions={<Link href="/dashboard" className={cx.btnSecondary}><Icon.ArrowLeft width={15} height={15} /> My Children</Link>} />
      <AdmissionForm mode="guardian" />
    </div>
  );
}
