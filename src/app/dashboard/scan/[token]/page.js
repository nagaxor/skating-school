"use client";

import { useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { api } from "@/lib/api";
import { Icon } from "@/components/Icons";
import { Avatar, cx } from "@/components/ui";

// Opened when a teacher scans a student's card with the phone's own camera.
// Access: "attendance.scan" (lib/rbac.js /dashboard/scan). The server decides
// the date and checks the branch scope, exactly like the in-app scanner.
export default function ScanResultPage() {
  const { token } = useParams();
  const [res, setRes] = useState(null); // { ok, already, student, date } | { ok:false, error }
  const sent = useRef(false);

  useEffect(() => {
    if (sent.current) return; // React strict mode runs effects twice in dev
    sent.current = true;
    api("/api/attendance/scan", { method: "POST", body: JSON.stringify({ code: token }) })
      .then((r) => { setRes({ ok: true, ...r }); navigator.vibrate?.(60); })
      .catch((e) => { setRes({ ok: false, error: e.message }); navigator.vibrate?.([80, 60, 80]); });
  }, [token]);

  return (
    <div className="max-w-md mx-auto pt-4 sm:pt-10">
      <div className={cx.card + " overflow-hidden text-center"}>
        {!res ? (
          <div className="p-10">
            <span className="inline-block w-10 h-10 border-4 border-ink-200 border-t-brand-600 rounded-full animate-spin" />
            <p className="text-sm text-ink-500 mt-4">Marking attendance…</p>
          </div>
        ) : res.ok ? (
          <div className="animate-scaleIn">
            <div className={`px-6 py-8 ${res.already ? "bg-gold-400/15" : "bg-emerald-500/10"}`}>
              <div className="relative inline-block">
                <Avatar name={res.student.name} initials={res.student.avatar} src={res.student.photo} size={88} className="!rounded-3xl" />
                <span className={`absolute -bottom-2 -right-2 w-9 h-9 rounded-full flex items-center justify-center ring-4 ring-white dark:ring-ink-900 ${res.already ? "bg-gold-400 text-ink-950" : "bg-emerald-500 text-white"}`}>
                  <Icon.Check width={18} height={18} strokeWidth={3} />
                </span>
              </div>
              <h1 className="font-display text-2xl font-semibold text-ink-950 dark:text-white mt-5">{res.student.name}</h1>
              <p className="text-sm text-ink-600 dark:text-ink-300 mt-1">{res.student.program}{res.student.club ? ` · ${res.student.club}` : ""}</p>
              <p className={`mt-4 inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-semibold ${res.already ? "bg-gold-400 text-ink-950" : "bg-emerald-500 text-white"}`}>
                {res.already ? "Already marked present today" : "Marked present"}
              </p>
              <p className="text-xs text-ink-500 mt-3">{res.date}</p>
            </div>
          </div>
        ) : (
          <div className="px-6 py-10 animate-scaleIn">
            <span className="mx-auto w-16 h-16 rounded-2xl bg-red-500/10 text-red-600 flex items-center justify-center"><Icon.X width={30} height={30} /></span>
            <h1 className="font-display text-xl font-semibold text-ink-950 dark:text-white mt-5">Not marked</h1>
            <p className="text-sm text-ink-600 dark:text-ink-300 mt-2">{res.error}</p>
          </div>
        )}
        <div className="p-4 border-t border-ink-100 dark:border-white/[0.06] flex gap-2 justify-center">
          <Link href="/dashboard/attendance" className={cx.btnPrimary}><Icon.Clipboard width={15} height={15} /> Today&apos;s attendance</Link>
        </div>
      </div>
      <p className="text-center text-xs text-ink-400 mt-4">Scan the next card with your camera, or use the Scan QR screen for fast batch scanning.</p>
    </div>
  );
}
