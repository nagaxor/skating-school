"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { can } from "@/lib/rbac";
import { Icon } from "@/components/Icons";
import { Avatar, Badge, ConfirmDialog, EmptyState, PageLoading, Toast, cx } from "@/components/ui";
import { timeDhaka } from "@/lib/time";

export const taka = (n) => `৳${Number(n || 0).toLocaleString("en-IN")}`;

export const TODAY = {
  present: { label: "In class today",            dot: "bg-emerald-400", pill: "bg-emerald-500/15 ring-emerald-500/30 text-emerald-300" },
  absent:  { label: "Absent today",              dot: "bg-red-400",     pill: "bg-red-500/15 ring-red-500/30 text-red-300" },
  pending: { label: "Class today · not marked",  dot: "bg-amber-400",   pill: "bg-amber-500/15 ring-amber-500/30 text-amber-300", pulse: true },
  no_class:{ label: "No class today",            dot: "bg-white/30",    pill: "bg-white/[0.07] ring-white/10 text-ink-300" },
};

// Shared loader for the guardian portal pages.
export function useMyChildren() {
  const [data, setData]   = useState(null);
  const [error, setError] = useState("");
  useEffect(() => { api("/api/my-children").then(setData).catch((e) => setError(e.message)); }, []);
  return { data, error };
}

export default function GuardianHome({ user }) {
  const { data, error } = useMyChildren();
  const [tab, setTab]   = useState("active"); // "active" | "inactive"
  const canAdd = can(user.role, "portal.add_child");
  const [requests, setRequests] = useState([]);
  const loadRequests = useCallback(() => { if (canAdd) api("/api/child-requests").then(setRequests).catch(() => {}); }, [canAdd]);
  useEffect(loadRequests, [loadRequests]);

  if (error) return <div className={cx.card}><EmptyState icon={Icon.AlertTriangle} title="Couldn't load your children" hint={error} /></div>;
  if (!data)  return <PageLoading statCards={2} />;

  const kids     = data.children;
  const active   = kids.filter(k => k.active);
  const inactive = kids.filter(k => !k.active);
  const shown    = tab === "active" ? active : inactive;
  const totalDue = active.reduce((s, k) => s + k.balance.outstanding, 0);
  const allPaid  = totalDue === 0 && active.length > 0;
  const hour     = new Date().getHours();
  const greet    = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const dateStr  = new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });

  return (
    <div className="space-y-5">

      {/* ── Hero greeting ───────────────────────────────────────────────────── */}
      <div className="relative overflow-hidden rounded-3xl bg-ink-950 text-white p-6 sm:p-8">
        <div className="absolute inset-0 grain" />
        <div className="absolute -top-28 -right-20 w-96 h-96 bg-[radial-gradient(closest-side,rgba(21,88,201,0.4),transparent)]" />
        <div className="absolute -bottom-20 -left-10 w-72 h-72 bg-[radial-gradient(closest-side,rgba(212,255,36,0.07),transparent)]" />
        <div className="relative flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="text-[12.5px] font-medium text-ink-400">{dateStr}</p>
            <h2 className="font-display text-[26px] sm:text-[32px] font-semibold tracking-tight mt-1">
              {greet}, <span className="text-lime-400">{user.name.split(" ")[0]}</span>
            </h2>
            <p className="text-sm text-ink-400 mt-1.5">
              {kids.length
                ? `Here's how your ${kids.length === 1 ? "child is" : `${kids.length} children are`} doing.`
                : "Your guardian portal"}
            </p>
            {canAdd && (
              <Link href="/dashboard/children/new" className="mt-4 inline-flex items-center gap-2 bg-lime-400 text-ink-950 font-semibold text-sm px-4 py-2.5 rounded-xl hover:bg-lime-300 active:scale-[0.98] transition">
                <Icon.Plus width={16} height={16} /> Add another child
              </Link>
            )}
          </div>

          {kids.length > 0 && (
            <div className={`rounded-2xl px-5 py-3.5 ring-1 backdrop-blur-sm ${
              allPaid
                ? "bg-emerald-500/10 ring-emerald-500/20"
                : "bg-amber-400/10 ring-amber-400/25"
            }`}>
              <div className="text-[11px] font-semibold uppercase tracking-widest text-ink-400 mb-0.5">
                {allPaid ? "Fees" : "Outstanding"}
              </div>
              <div className={`font-display text-2xl font-semibold tabular ${
                allPaid ? "text-emerald-300" : "text-amber-300"
              }`}>
                {allPaid ? "All paid ✓" : taka(totalDue)}
              </div>
            </div>
          )}
        </div>
      </div>


      <ChildRequests requests={requests} onChanged={loadRequests} />

      {/* ── Tab bar ─────────────────────────────────────────────────────────── */}
      {kids.length > 0 && (
        <div className="flex gap-1 p-1 rounded-2xl bg-ink-100 dark:bg-white/[0.05] w-72 mx-auto">
          {[
            { key: "active",   label: "Active",      count: active.length },
            { key: "inactive", label: "Deactivated",  count: inactive.length },
          ].map(({ key, label, count }) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={`inline-flex items-center justify-center gap-2 flex-1 py-2 rounded-xl text-[13px] font-semibold transition-all duration-150 ${
                tab === key
                  ? key === "active"
                    ? "bg-white dark:bg-ink-800 text-ink-950 dark:text-white shadow-sm"
                    : "bg-white dark:bg-ink-800 text-red-600 dark:text-red-400 shadow-sm"
                  : "text-ink-500 dark:text-ink-400 hover:text-ink-700 dark:hover:text-ink-200"
              }`}
            >
              {label}
              {count > 0 && (
                <span className={`text-[11px] font-bold px-1.5 py-0.5 rounded-full min-w-[20px] text-center ${
                  tab === key
                    ? key === "active"
                      ? "bg-brand-600 text-white"
                      : "bg-red-500 text-white"
                    : "bg-ink-200 dark:bg-white/10 text-ink-500 dark:text-ink-400"
                }`}>
                  {count}
                </span>
              )}
            </button>
          ))}
        </div>
      )}

      {/* ── Child cards ─────────────────────────────────────────────────────── */}
      {kids.length === 0 ? (
        <div className={cx.card}>
          <EmptyState icon={Icon.Users} title="No children linked yet"
            hint={canAdd ? "Send your child's details and the school office will add them after checking." : "Ask the school office to link your child's admission to this account."}
            action={canAdd && <Link href="/dashboard/children/new" className={cx.btnPrimary}><Icon.Plus width={16} height={16} /> Add your child</Link>} />
        </div>
      ) : shown.length === 0 ? (
        <div className={cx.card}>
          <EmptyState
            icon={tab === "active" ? Icon.Users : Icon.X}
            title={tab === "active" ? "No active enrolments" : "No deactivated enrolments"}
            hint={tab === "active" ? "All enrolments are currently deactivated." : "All children have active enrolments."}
          />
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {shown.map((k) => <ChildCard key={k.id} child={k} />)}
        </div>
      )}

      {/* ── Privacy note ────────────────────────────────────────────────────── */}
      <div className="flex items-center gap-2.5 px-1 text-[12px] text-ink-400 dark:text-ink-500">
        <Icon.Lock width={13} height={13} className="flex-shrink-0" />
        <span>Only you and the school can see your children&apos;s records. A child is added to your account only after the school office approves it.</span>
      </div>
    </div>
  );
}

const REQUEST_STATUS = {
  pending:  { label: "Waiting for approval", tone: "amber" },
  approved: { label: "Approved", tone: "emerald" },
  rejected: { label: "Not approved", tone: "red" },
};
const shortDate = (d) => new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short" });

// The guardian's "add a child" requests: pending ones, plus anything reviewed in the last 30 days.
function ChildRequests({ requests, onChanged }) {
  const [withdraw, setWithdraw] = useState(null);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState(null);
  const monthAgo = Date.now() - 30 * 24 * 3600 * 1000;
  const shown = requests.filter((r) => r.status === "pending" || new Date(r.decidedAt || r.createdAt).getTime() > monthAgo);
  if (!shown.length && !toast) return null;

  const confirmWithdraw = async () => {
    setBusy(true);
    try {
      await api(`/api/child-requests?id=${encodeURIComponent(withdraw.id)}`, { method: "DELETE" });
      setToast({ message: "Request withdrawn" });
      onChanged();
    } catch (e) { setToast({ message: e.message, tone: "red" }); } finally { setBusy(false); setWithdraw(null); }
  };

  return (
    <>
      {shown.length > 0 && (
        <div className={cx.card}>
          <div className="px-4 sm:px-5 pt-4 pb-2 text-[12px] font-semibold uppercase tracking-[0.12em] text-ink-400">Requests to add a child</div>
          <ul className="divide-y divide-ink-100 dark:divide-white/[0.05]">
            {shown.map((r) => {
              const s = REQUEST_STATUS[r.status] || REQUEST_STATUS.pending;
              return (
                <li key={r.id} className="px-4 sm:px-5 py-3 flex items-center gap-3">
                  <Avatar name={r.name} size={36} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-ink-900 dark:text-white truncate">{r.name}</span>
                      <Badge tone={s.tone} dot>{s.label}</Badge>
                    </div>
                    <div className="text-[12.5px] text-ink-500 dark:text-ink-400 truncate">
                      {r.status === "pending" && `Sent ${shortDate(r.createdAt)}${r.club ? ` · ${r.club}` : ""}`}
                      {r.status === "approved" && "Added to My Children"}
                      {r.status === "rejected" && (r.note || "Please contact the school office.")}
                    </div>
                  </div>
                  {r.status === "pending" && <button onClick={() => setWithdraw(r)} className={cx.btnGhost}>Withdraw</button>}
                  {r.status === "approved" && r.studentId && <Link href={`/dashboard/children/${r.studentId}`} className={cx.btnGhost}>Open <Icon.ChevronRight width={13} height={13} /></Link>}
                </li>
              );
            })}
          </ul>
        </div>
      )}
      <ConfirmDialog open={!!withdraw} title={`Withdraw the request for ${withdraw?.name}?`} message="The school office won't review it. You can send a new one any time."
        confirmLabel="Withdraw" tone="danger" busy={busy} onConfirm={confirmWithdraw} onCancel={() => setWithdraw(null)} />
      <Toast message={toast?.message} tone={toast?.tone} onClose={() => setToast(null)} />
    </>
  );
}

function ChildCard({ child: k }) {
  const inactive = !k.active;
  const t        = TODAY[k.today] || TODAY.no_class;
  const rate     = k.month.total ? Math.round((k.month.present / k.month.total) * 100) : null;
  const r = 28, circ = 2 * Math.PI * r;
  const ringColor = rate == null ? "transparent" : rate >= 75 ? "#10B981" : "#F59E0B";

  return (
    <Link
      href={`/dashboard/children/${k.id}`}
      className={`group flex flex-col overflow-hidden rounded-3xl ring-1 transition-all duration-200
        ${inactive
          ? "bg-ink-100 dark:bg-ink-900/60 ring-ink-200 dark:ring-white/[0.06] hover:shadow-md"
          : "bg-white dark:bg-ink-900 ring-ink-900/[0.07] dark:ring-white/[0.07] hover:shadow-lift hover:-translate-y-0.5"
        }`}
    >
      {/* ── Card header ── */}
      <div className={`relative overflow-hidden p-5 pb-4 ${
        inactive
          ? "bg-gradient-to-br from-ink-700 to-ink-800"
          : "bg-gradient-to-br from-[#06101f] via-[#091628] to-[#0a1a35]"
      } text-white`}>
        <div className="absolute inset-0 grain" />

        {/* Background glow */}
        {!inactive && (
          <>
            <div className="absolute -top-20 -right-12 w-56 h-56 bg-[radial-gradient(closest-side,rgba(21,88,201,0.45),transparent)]" />
            <div className="absolute -bottom-10 -left-6 w-40 h-40 bg-[radial-gradient(closest-side,rgba(212,255,36,0.06),transparent)]" />
          </>
        )}

        {/* Deactivated label */}
        {inactive && (
          <div className="absolute top-3.5 right-3.5 inline-flex items-center gap-1.5 rounded-full bg-red-500/25 ring-1 ring-red-400/40 px-3 py-1 text-[11px] font-bold text-red-300 tracking-wide uppercase">
            <span className="w-1.5 h-1.5 rounded-full bg-red-400" />
            Deactivated
          </div>
        )}

        {/* Profile row */}
        <div className="relative flex items-center gap-4">
          <div className="relative flex-shrink-0">
            <Avatar
              name={k.name}
              initials={k.avatar}
              src={k.photo}
              size={56}
              className={`!rounded-2xl ring-2 ${inactive ? "ring-white/5 grayscale opacity-60" : "ring-white/15"}`}
            />
            {inactive && (
              <div className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-red-500 ring-2 ring-ink-800 flex items-center justify-center">
                <Icon.X width={10} height={10} className="text-white" />
              </div>
            )}
          </div>

          <div className="flex-1 min-w-0 pr-2">
            <h3 className={`font-display text-[17px] font-semibold leading-tight truncate ${inactive ? "text-ink-300" : "text-white"}`}>
              {k.name}
            </h3>
            <div className={`text-[12.5px] mt-0.5 truncate ${inactive ? "text-ink-500" : "text-ink-400"}`}>
              {k.program} · {k.club?.name || "No branch"}
            </div>
            {k.relation && (
              <div className="text-[11px] text-ink-500 mt-0.5 capitalize">{k.relation}</div>
            )}
          </div>

          <Icon.ChevronRight
            width={16} height={16}
            className={`flex-shrink-0 transition-transform group-hover:translate-x-0.5 ${inactive ? "text-ink-600" : "text-ink-500 group-hover:text-ink-300"}`}
          />
        </div>

        {/* Status pill */}
        <div className="relative mt-4">
          {inactive ? (
            <span className="inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-[12px] font-semibold bg-red-500/10 ring-1 ring-red-500/20 text-red-400">
              <Icon.X width={11} height={11} />
              Not enrolled — contact school to reactivate
            </span>
          ) : (
            <span className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-[12px] font-semibold ring-1 ${t.pill}`}>
              <span className={`w-1.5 h-1.5 rounded-full ${t.dot} ${t.pulse ? "animate-pulse" : ""}`} />
              {t.label}
              {k.today === "present" && k.todayAt && <span className="font-medium opacity-80">· {timeDhaka(k.todayAt)}</span>}
            </span>
          )}
        </div>
      </div>

      {/* ── Stats row ── */}
      <div className={`grid grid-cols-3 divide-x flex-1 ${
        inactive
          ? "divide-ink-200 dark:divide-white/[0.04] bg-ink-50 dark:bg-ink-900/40"
          : "divide-ink-100 dark:divide-white/[0.06] bg-white dark:bg-ink-900"
      }`}>
        {/* Attendance */}
        <div className="p-4 flex flex-col items-center justify-center gap-2 text-center">
          <div className="relative w-14 h-14">
            <svg width="56" height="56" viewBox="0 0 72 72" className="-rotate-90" aria-hidden="true">
              <circle cx="36" cy="36" r={r} fill="none" strokeWidth="6" className="stroke-ink-100 dark:stroke-white/10" />
              {rate !== null && rate > 0 && (
                <circle
                  cx="36" cy="36" r={r} fill="none" strokeWidth="6" strokeLinecap="round"
                  stroke={ringColor}
                  strokeDasharray={`${(rate / 100) * circ} ${circ}`}
                  style={{ transition: "stroke-dasharray 0.6s ease" }}
                />
              )}
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
              <span className={`text-[13px] font-black tabular ${inactive ? "text-ink-400" : "text-ink-900 dark:text-white"}`}>
                {rate === null ? "—" : `${rate}%`}
              </span>
            </div>
          </div>
          <div>
            <div className="text-[11px] font-medium text-ink-500 dark:text-ink-400">This month</div>
            <div className="text-[11px] text-ink-400 tabular mt-0.5">{k.month.present}/{k.month.total} classes</div>
          </div>
        </div>

        {/* Next class */}
        <div className="p-4 flex flex-col justify-center gap-1">
          <div className="text-[11px] font-medium text-ink-500 dark:text-ink-400 flex items-center gap-1">
            <Icon.Calendar width={10} height={10} /> Next class
          </div>
          {k.nextClass ? (
            <>
              <div className={`text-[14px] font-semibold truncate ${inactive ? "text-ink-400" : "text-ink-950 dark:text-white"}`}>
                {k.nextClass.day}
              </div>
              <div className="text-[11px] text-ink-400 truncate">{k.nextClass.time}</div>
            </>
          ) : (
            <div className="text-[13px] font-medium text-ink-400">Not scheduled</div>
          )}
        </div>

        {/* Balance */}
        <div className="p-4 flex flex-col justify-center gap-1">
          <div className="text-[11px] font-medium text-ink-500 dark:text-ink-400 flex items-center gap-1">
            <Icon.Wallet width={10} height={10} /> Balance
          </div>
          {k.balance.outstanding ? (
            <>
              <div className="font-display text-[15px] font-semibold text-amber-600 dark:text-amber-300 tabular">
                {taka(k.balance.outstanding)}
              </div>
              <div className="text-[11px] text-amber-500/80 dark:text-amber-400/70">
                {k.balance.dueMonths} month{k.balance.dueMonths === 1 ? "" : "s"} due
              </div>
            </>
          ) : (
            <>
              <div className="font-display text-[15px] font-semibold text-emerald-600 dark:text-emerald-400">
                Paid ✓
              </div>
              <div className="text-[11px] text-emerald-600/60 dark:text-emerald-400/50">Up to date</div>
            </>
          )}
        </div>
      </div>
    </Link>
  );
}
