"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth-context";
import { api } from "@/lib/api";
import { Icon } from "@/components/Icons";
import { PageLoading, EmptyState, Toast, ModalShell, cx } from "@/components/ui";
import { downloadCsv } from "@/lib/csv";
import Link from "next/link";
import { can } from "@/lib/rbac";

const METHOD_LABEL = { cash: "Cash", bkash: "bKash", nagad: "Nagad", rocket: "Rocket", bank_transfer: "Bank Transfer" };
const TYPE_LABEL = { monthly_fee: "Monthly Fee", admission_fee: "Admission Fee", equipment: "Equipment", event_fee: "Event Fee" };
// Same "December 2026" label format that payments store in `month`.
const thisMonthLabel = () => new Date().toLocaleDateString("en-US", { timeZone: "Asia/Dhaka", month: "long", year: "numeric" });

export default function FeesPage() {
  const { user } = useAuth();
  const [payments, setPayments] = useState([]);
  const [students, setStudents] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);
  const [search, setSearch] = useState("");
  const [monthFilter, setMonthFilter] = useState(thisMonthLabel);

  const load = () => Promise.all([api("/api/payments?limit=500"), api("/api/students")]).then(([p, s]) => { setPayments(p); setStudents(s); }).finally(() => setLoading(false));
  useEffect(() => { load(); }, []);

  const canRecord = can(user.role, "payments.create");

  const handleAdd = async (form) => {
    const res = await api("/api/payments", { method: "POST", body: JSON.stringify(form) });
    setShowModal(false);
    setToast({ message: `Payment recorded · ${res.receiptNo}`, tone: "emerald" });
    setTimeout(() => setToast(null), 3500);
    load();
  };

  if (loading) return <PageLoading />;

  // Distinct months for the filter dropdown, most recent first.
  const months = [...new Set([thisMonthLabel(), ...payments.map(p => p.month).filter(Boolean)])].sort((a, b) => {
    const toDate = s => new Date(s);
    return toDate(b) - toDate(a);
  });

  const q = search.trim().toLowerCase();
  const displayed = payments.filter(p => {
    const matchSearch = !q || p.studentName?.toLowerCase().includes(q) || p.receiptNo?.toLowerCase().includes(q);
    const matchMonth  = !monthFilter || p.month === monthFilter;
    return matchSearch && matchMonth;
  });

  const total = displayed.reduce((s, p) => s + p.amount, 0);

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div className="min-w-0">
          <h2 className="font-display text-[22px] sm:text-2xl font-semibold tracking-tight text-ink-950 dark:text-white">{canRecord ? "Fees & payments" : "My payments"}</h2>
          <p className="text-sm text-ink-500 dark:text-ink-400 mt-1">{monthFilter || "All months"}{q ? ` · “${search.trim()}”` : ""}</p>
        </div>
        {/* auto-cols-fr: both boxes take the width of the wider one. */}
        <div className="flex-shrink-0 inline-grid grid-flow-col auto-cols-fr gap-2" aria-live="polite">
          <div className="rounded-2xl bg-lime-400 text-ink-950 px-4 py-2 text-center shadow-sm min-w-[96px] sm:min-w-[120px]">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-ink-950/65">Taka</div>
            <div className="font-display text-lg sm:text-2xl font-bold tabular leading-tight">৳{total.toLocaleString("en-IN")}</div>
          </div>
          <div className="rounded-2xl bg-brand-600 text-white px-4 py-2 text-center shadow-sm min-w-[96px] sm:min-w-[120px]">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-white/70">Payments</div>
            <div className="font-display text-lg sm:text-2xl font-bold tabular leading-tight">{displayed.length}</div>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 flex-wrap">
          {displayed.length > 0 && (
            <button className={cx.btnSecondary} onClick={() => downloadCsv(`payments-${new Date().toISOString().slice(0, 10)}.csv`, displayed, [
              { label: "Receipt", value: "receiptNo" }, { label: "Date", value: "date" }, { label: "Student", value: "studentName" },
              { label: "Branch", value: "club" }, { label: "Type", value: "type" }, { label: "Month", value: "month" },
              { label: "Method", value: "method" }, { label: "Amount (BDT)", value: "amount" },
            ])}><Icon.Download width={15} height={15} /> Export</button>
          )}
          {canRecord && <button onClick={() => setShowModal(true)} className={cx.btnPrimary}><Icon.Plus width={16} height={16} /> Record payment</button>}
      </div>

      {/* ── Search + Month filter ── */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Icon.Search width={15} height={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-400 pointer-events-none" />
          <input
            type="text"
            placeholder="Search by student name or receipt…"
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full h-10 pl-9 pr-4 rounded-xl text-sm bg-white dark:bg-ink-900 ring-1 ring-ink-900/10 dark:ring-white/10 focus:ring-2 focus:ring-brand-500 outline-none transition-shadow text-ink-900 dark:text-white placeholder:text-ink-400"
          />
          {search && (
            <button onClick={() => setSearch("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-400 hover:text-ink-700 dark:hover:text-white">
              <Icon.X width={14} height={14} />
            </button>
          )}
        </div>
        <div className="relative sm:w-52">
          <Icon.Calendar width={14} height={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-400 pointer-events-none" />
          <select
            value={monthFilter}
            onChange={e => setMonthFilter(e.target.value)}
            className="w-full h-10 pl-9 pr-4 rounded-xl text-sm bg-white dark:bg-ink-900 ring-1 ring-ink-900/10 dark:ring-white/10 focus:ring-2 focus:ring-brand-500 outline-none transition-shadow text-ink-900 dark:text-white appearance-none cursor-pointer"
          >
            <option value="">All months</option>
            {months.map(m => <option key={m} value={m}>{m}</option>)}
          </select>
        </div>
      </div>

      <div className={cx.card}>
        {displayed.length === 0 ? (
          <EmptyState icon={Icon.CreditCard} title={payments.length === 0 ? "No payments recorded" : "No payments match your filter"} hint={payments.length > 0 ? "Try a different name, receipt number, or month." : undefined} />
        ) : (
          <>
            <div className="md:hidden divide-y divide-ink-100 dark:divide-white/[0.05]">
              {displayed.map((p) => (
                <Link key={p.id} href={`/dashboard/receipt/${p.id}`} className="block p-4 active:bg-slate-50 dark:active:bg-slate-700/60 transition-colors">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      {canRecord && <div className="font-semibold text-[15px] text-slate-800 dark:text-slate-100 truncate">{p.studentName}</div>}
                      <div className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">{p.receiptNo} · {p.date}</div>
                    </div>
                    <div className="font-display font-semibold text-ink-950 dark:text-white text-[15px] flex-shrink-0">৳{p.amount.toLocaleString()}</div>
                  </div>
                  <div className="flex items-center gap-2 mt-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="bg-slate-100 dark:bg-white/10 rounded-full px-2.5 py-1 font-medium">{TYPE_LABEL[p.type] || p.type}</span>
                    <span className="bg-slate-100 dark:bg-white/10 rounded-full px-2.5 py-1 font-medium">{METHOD_LABEL[p.method] || p.method}</span>
                    <span className="truncate">{p.month}</span>
                  </div>
                </Link>
              ))}
            </div>
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-sm">
                <thead><tr className={cx.thead}>
                  {canRecord && <th className={cx.th}>Student</th>}
                  <th className={cx.th}>Receipt #</th><th className={cx.th}>Amount</th><th className={cx.th}>Type</th>
                  <th className={cx.th}>Month</th><th className={cx.th}>Method</th><th className={cx.th}>Date</th><th className={cx.th}>Action</th>
                </tr></thead>
                <tbody>
                  {displayed.map((p) => (
                    <tr key={p.id} className={cx.tr}>
                      {canRecord && <td className={cx.td + " font-semibold"}>{p.studentName}</td>}
                      <td className={cx.td + " font-semibold text-slate-600 dark:text-slate-300"}>{p.receiptNo}</td>
                      <td className={cx.td + " font-display font-semibold text-ink-950 dark:text-white"}>৳{p.amount.toLocaleString()}</td>
                      <td className={cx.td}>{TYPE_LABEL[p.type] || p.type}</td>
                      <td className={cx.td}>{p.month}</td>
                      <td className={cx.td}>{METHOD_LABEL[p.method] || p.method}</td>
                      <td className={cx.td + " text-slate-400 dark:text-slate-500"}>{p.date}</td>
                      <td className={cx.td}><Link href={`/dashboard/receipt/${p.id}`} className={cx.link}>View Receipt →</Link></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {showModal && <AddPaymentModal students={students} onClose={() => setShowModal(false)} onAdd={handleAdd} />}
      <Toast message={toast?.message} tone={toast?.tone} onClose={() => setToast(null)} />
    </div>
  );
}

// Native <input type="month"> gives "2026-08"; payments store/display a
// human label like "August 2026" everywhere else (receipts, tables), so
// convert on the way out rather than changing that stored format.
function monthInputToLabel(value) {
  if (!value) return "";
  const [y, m] = value.split("-").map(Number);
  if (!y || !m) return "";
  return new Date(y, m - 1, 1).toLocaleDateString("en-US", { month: "long", year: "numeric" });
}

function AddPaymentModal({ students, onClose, onAdd }) {
  const thisMonth = new Date().toISOString().slice(0, 7); // "2026-08"
  const [form, setForm] = useState({ studentId: students[0]?.id || "", amount: "2000", method: "cash", type: "monthly_fee", month: monthInputToLabel(thisMonth) });
  const [monthRaw, setMonthRaw] = useState(thisMonth);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const u = (k, v) => setForm((p) => ({ ...p, [k]: v }));

  const submit = async () => {
    setError(""); setSubmitting(true);
    try { await onAdd({ ...form, amount: Number(form.amount) }); } catch (e) { setError(e.message); }
    finally { setSubmitting(false); }
  };

  return (
    <ModalShell
      title="Record Payment"
      onClose={onClose}
      footer={<>
        <button onClick={onClose} className={cx.btnSecondary}>Cancel</button>
        <button disabled={!form.studentId || !form.amount || !form.month || submitting} onClick={submit} className={cx.btnPrimary}>{submitting ? "Recording…" : "Record Payment"}</button>
      </>}
    >
      {error && <div className="bg-red-500/[0.07] ring-1 ring-red-500/20 text-red-700 dark:text-red-300 text-sm px-4 py-3 rounded-xl">{error}</div>}
      {students.length === 0 ? (
        <div className="text-sm text-slate-500 dark:text-slate-400">No students available. Add a student first.</div>
      ) : (
        <div><label className={cx.label}>Student *</label>
          <select className={cx.input} value={form.studentId} onChange={(e) => u("studentId", e.target.value)}>
            {students.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div><label className={cx.label}>Amount (৳) *</label><input type="number" min="1" className={cx.input} value={form.amount} onChange={(e) => u("amount", e.target.value)} /></div>
        <div><label className={cx.label}>Method</label>
          <select className={cx.input} value={form.method} onChange={(e) => u("method", e.target.value)}>
            {Object.entries(METHOD_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div><label className={cx.label}>Type</label>
          <select className={cx.input} value={form.type} onChange={(e) => {
            const t = e.target.value;
            u("type", t);
            if (t === "monthly_fee") u("month", monthInputToLabel(monthRaw));
          }}>
            {Object.entries(TYPE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </div>
        {form.type === "monthly_fee" ? (
          <div><label className={cx.label}>Month *</label>
            <input type="month" className={cx.input} value={monthRaw} onChange={(e) => { setMonthRaw(e.target.value); u("month", monthInputToLabel(e.target.value)); }} />
          </div>
        ) : (
          <div><label className={cx.label}>Description *</label><input className={cx.input} placeholder="e.g. Skates - Size 8" value={form.month} onChange={(e) => u("month", e.target.value)} /></div>
        )}
      </div>
    </ModalShell>
  );
}
