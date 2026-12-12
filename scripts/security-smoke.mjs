// End-to-end security smoke test against a RUNNING local app.
// Usage: ADMIN_EMAIL=... ADMIN_PASSWORD=... node scripts/security-smoke.mjs [baseUrl]
// Creates a temporary instructor, exercises lockout / revocation / validation,
// then deletes it. Never point this at production.
const BASE = process.argv[2] || "http://localhost:3000";
if (!/^http:\/\/(localhost|127\.0\.0\.1)/.test(BASE)) throw new Error("Refusing to run against a non-local URL");
const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
if (!ADMIN_EMAIL || !ADMIN_PASSWORD) throw new Error("Set ADMIN_EMAIL and ADMIN_PASSWORD");

let failures = 0;
const check = (name, cond, extra = "") => {
  console.log(`${cond ? "PASS" : "FAIL"}  ${name}${extra ? `  (${extra})` : ""}`);
  if (!cond) failures++;
};

async function call(path, { method = "GET", body, cookie } = {}) {
  const res = await fetch(BASE + path, {
    method,
    headers: { "Content-Type": "application/json", Origin: BASE, ...(cookie ? { Cookie: cookie } : {}) },
    body: body ? JSON.stringify(body) : undefined,
    redirect: "manual",
  });
  const setCookie = res.headers.get("set-cookie");
  const token = setCookie?.match(/oss-token=([^;]*)/)?.[1];
  let data = null;
  try { data = await res.json(); } catch {}
  return { status: res.status, data, cookie: token ? `oss-token=${token}` : null };
}

const login = (email, password) => call("/api/auth", { method: "POST", body: { email, password } });

const admin = await login(ADMIN_EMAIL, ADMIN_PASSWORD);
check("admin login", admin.status === 200);
const A = admin.cookie;

const email = `smoke-${Date.now()}@local.test`;
const pw1 = "Smoke-pass-123";
const created = await call("/api/instructors", { method: "POST", cookie: A, body: { name: "Smoke Test", email, password: pw1 } });
check("create temp instructor", created.status === 201);
const userId = created.data?.userId;

try {
  check("weak password rejected on create", (await call("/api/instructors", { method: "POST", cookie: A, body: { name: "Weak", email: `weak-${Date.now()}@local.test`, password: "abcdefgh" } })).status === 400);

  const unknown = await login(`nobody-${Date.now()}@local.test`, "whatever1");
  check("unknown email gives generic 401", unknown.status === 401 && /Invalid email or password/.test(unknown.data?.error || ""));

  let last;
  for (let i = 0; i < 5; i++) last = await login(email, "wrong-password-1");
  check("5 wrong passwords lock the account", last.status === 423, `status ${last.status}`);
  check("correct password refused while locked", (await login(email, pw1)).status === 423);

  const pw2 = "Reset-pass-456";
  check("admin password reset", (await call("/api/users/password", { method: "POST", cookie: A, body: { userId, password: pw2 } })).status === 200);
  const s1 = await login(email, pw2);
  check("reset unlocks + login works", s1.status === 200);

  check("instructor blocked from admin API", (await call("/api/audit", { cookie: s1.cookie })).status === 403);

  check("deactivate user", (await call("/api/users/status", { method: "PATCH", cookie: A, body: { userId, active: false } })).status === 200);
  check("deactivated session revoked", (await call("/api/students", { cookie: s1.cookie })).status === 401);
  check("deactivated cannot log in", (await login(email, pw2)).status === 401);
  check("reactivate user", (await call("/api/users/status", { method: "PATCH", cookie: A, body: { userId, active: true } })).status === 200);

  const devA = await login(email, pw2);
  const devB = await login(email, pw2);
  const pw3 = "Changed-pass-789";
  const changed = await call("/api/auth/password", { method: "POST", cookie: devB.cookie, body: { currentPassword: pw2, newPassword: pw3 } });
  check("password change", changed.status === 200);
  check("other device signed out after password change", (await call("/api/students", { cookie: devA.cookie })).status === 401);
  check("current device keeps working (new cookie)", (await call("/api/students", { cookie: changed.cookie })).status === 200);

  check("sign out everywhere", (await call("/api/auth/sessions", { method: "DELETE", cookie: changed.cookie })).status === 200);
  check("session dead after sign-out-everywhere", (await call("/api/students", { cookie: changed.cookie })).status === 401);

  check("cannot deactivate yourself", (await call("/api/users/status", { method: "PATCH", cookie: A, body: { userId: "self", active: false } })).status !== 200);

  // The public form has no photo: a "photo" key (any content) is an unknown field and is refused.
  const svg = await call("/api/admission", { method: "POST", body: { photo: "data:image/svg+xml;base64,PHN2Zy8+" } });
  check("public admission refuses a photo field", svg.status === 400 && !svg.data?.success);

  const badOrigin = await fetch(BASE + "/api/auth", { method: "POST", headers: { "Content-Type": "application/json", Origin: "https://evil.example" }, body: "{}" });
  check("cross-origin POST rejected", badOrigin.status === 403);

  const audit = await call("/api/audit", { cookie: A });
  const actions = new Set((audit.data?.items || []).map((i) => i.action));
  check("audit log records events", ["auth.locked", "user.password_reset", "user.deactivate", "auth.password_change", "auth.logout_all"].every((a) => actions.has(a)));
} finally {
  const del = await call(`/api/staff?userId=${userId}`, { method: "DELETE", cookie: A });
  check("cleanup temp instructor", del.status === 200, `status ${del.status}`);
}

// ── Guardian portal: IDOR / tenant isolation ─────────────────────────────
console.log("\n— guardian isolation —");
const tag = Date.now();
const kids = [];
const guardians = [];
try {
  for (let i = 0; i < 3; i++) {
    const r = await call("/api/students", { method: "POST", cookie: A, body: { name: `Kid ${i} ${tag}`, email: `kid${i}-${tag}@local.test`, password: "Kid-pass-123", guardian: "Parent" } });
    kids.push(r.data?.id);
  }
  check("create 3 temp students", kids.every(Boolean));
  const pays = [];
  for (const id of kids) pays.push((await call("/api/payments", { method: "POST", cookie: A, body: { studentId: id, amount: 2000, method: "cash", type: "monthly_fee", month: "January 2026" } })).data?.id);
  await call("/api/attendance", { method: "POST", cookie: A, body: { date: new Date().toISOString().slice(0, 10), records: kids.map((studentId) => ({ studentId, status: "present" })) } });

  const gA = await call("/api/guardians", { method: "POST", cookie: A, body: { name: "Guardian A", email: `ga-${tag}@local.test`, password: "Guard-pass-1", children: [{ studentId: kids[0], relation: "Father" }, { studentId: kids[1], relation: "Father" }] } });
  const gB = await call("/api/guardians", { method: "POST", cookie: A, body: { name: "Guardian B", email: `gb-${tag}@local.test`, password: "Guard-pass-1", children: [{ studentId: kids[2], relation: "Mother" }] } });
  guardians.push(gA.data?.userId, gB.data?.userId);
  check("create 2 guardians", gA.status === 201 && gB.status === 201);
  const GA = (await login(`ga-${tag}@local.test`, "Guard-pass-1")).cookie;
  const GB = (await login(`gb-${tag}@local.test`, "Guard-pass-1")).cookie;

  const mine = await call("/api/my-children", { cookie: GA });
  const mineIds = (mine.data?.children || []).map((c) => c.id).sort();
  check("guardian A sees exactly their 2 children", JSON.stringify(mineIds) === JSON.stringify([kids[0], kids[1]].sort()));
  check("my-children omits NID/birth-reg", !JSON.stringify(mine.data).match(/Nid|birthReg/));
  check("guardian B sees exactly 1 child", (await call("/api/my-children", { cookie: GB })).data?.children?.length === 1);

  const other = kids[2];
  check("IDOR: A cannot open B's child (students?id)", (await call(`/api/students?id=${other}`, { cookie: GA })).status === 404);
  check("IDOR: A's student list has only own kids", ((await call("/api/students", { cookie: GA })).data || []).every((s) => [kids[0], kids[1]].includes(s.id)));
  check("IDOR: A gets no payments for B's child", ((await call(`/api/payments?studentId=${other}`, { cookie: GA })).data || []).length === 0);
  check("IDOR: A's payment list has only own kids", ((await call("/api/payments", { cookie: GA })).data || []).every((p) => [kids[0], kids[1]].includes(p.studentId)));
  check("IDOR: A gets no attendance for B's child", ((await call(`/api/attendance?studentId=${other}`, { cookie: GA })).data || []).length === 0);
  check("IDOR: A cannot open B's child's receipt", (await call(`/api/receipts?id=${pays[2]}`, { cookie: GA })).status === 404);
  check("A can open own child's receipt", (await call(`/api/receipts?id=${pays[0]}`, { cookie: GA })).status === 200);

  check("guardian cannot record payments", (await call("/api/payments", { method: "POST", cookie: GA, body: { studentId: kids[0], amount: 1, method: "cash", type: "monthly_fee", month: "X" } })).status === 403);
  check("guardian cannot mark attendance", (await call("/api/attendance", { method: "POST", cookie: GA, body: { date: "2026-01-01", records: [{ studentId: kids[0], status: "absent" }] } })).status === 403);
  check("guardian cannot edit students", (await call("/api/students", { method: "PATCH", cookie: GA, body: { id: kids[0], name: "Hacked" } })).status === 403);
  check("guardian cannot post notices", (await call("/api/notices", { method: "POST", cookie: GA, body: { title: "x", body: "yy" } })).status === 403);
  check("guardian cannot deactivate users", (await call("/api/users/status", { method: "PATCH", cookie: GA, body: { userId: guardians[1], active: false } })).status === 403);
  check("guardian cannot manage guardians", (await call("/api/guardians", { cookie: GA })).status === 403 && (await call("/api/guardians", { method: "PATCH", cookie: GA, body: { guardianId: guardians[0], link: { studentId: other } } })).status === 403);
  for (const p of ["/api/staff", "/api/audit", "/api/instructors"]) check(`guardian blocked from ${p}`, (await call(p, { cookie: GA })).status === 403);
  check("student role cannot use guardian portal", (await call("/api/my-children", { cookie: (await login(`kid0-${tag}@local.test`, "Kid-pass-123")).cookie })).status === 403);

  check("unlink child", (await call("/api/guardians", { method: "PATCH", cookie: A, body: { guardianId: guardians[0], unlink: kids[1] } })).status === 200);
  check("unlinked child disappears immediately", (await call(`/api/students?id=${kids[1]}`, { cookie: GA })).status === 404);
} finally {
  for (const g of guardians) if (g) await call(`/api/guardians?userId=${g}`, { method: "DELETE", cookie: A });
  for (const k of kids) if (k) await call(`/api/students?id=${k}`, { method: "DELETE", cookie: A });
  console.log("cleanup guardian fixtures done");
}

// ── RBAC matrix: every role × every protected endpoint ───────────────────
// Reads the real matrix from src/lib/rbac.js. Bodies are deliberately empty or
// invalid, so an ALLOWED role gets past authorization and then fails
// validation (400/404) without changing data; a DENIED role must get 403.
console.log("\n— RBAC matrix —");
{
  const { readFileSync } = await import("node:fs");
  const { fileURLToPath } = await import("node:url");
  const rbacSrc = readFileSync(fileURLToPath(new URL("../src/lib/rbac.js", import.meta.url)), "utf8");
  const { can, ROLES } = await import("data:text/javascript;base64," + Buffer.from(rbacSrc).toString("base64"));

  const t = Date.now();
  const made = { users: [], students: [], clubs: [] };
  const club = await call("/api/clubs", { method: "POST", cookie: A, body: { name: `RBAC Test ${t}`, location: "Test" } });
  made.clubs.push(club.data?.id);
  const inst = await call("/api/instructors", { method: "POST", cookie: A, body: { name: "RBAC Instructor", email: `rbac-i-${t}@local.test`, password: "Rbac-pass-123", clubId: club.data?.id } });
  made.users.push(inst.data?.userId);
  const stu = await call("/api/students", { method: "POST", cookie: A, body: { name: "RBAC Student", email: `rbac-s-${t}@local.test`, password: "Rbac-pass-123", guardian: "Parent", clubId: club.data?.id } });
  made.students.push(stu.data?.id);
  const gua = await call("/api/guardians", { method: "POST", cookie: A, body: { name: "RBAC Guardian", email: `rbac-g-${t}@local.test`, password: "Rbac-pass-123", children: [{ studentId: stu.data?.id, relation: "Father" }] } });
  made.users.push(gua.data?.userId);

  const cookies = {
    admin: A,
    instructor: (await login(`rbac-i-${t}@local.test`, "Rbac-pass-123")).cookie,
    student: (await login(`rbac-s-${t}@local.test`, "Rbac-pass-123")).cookie,
    guardian: (await login(`rbac-g-${t}@local.test`, "Rbac-pass-123")).cookie,
  };
  check("RBAC fixtures: one signed-in user per role", Object.values(cookies).every(Boolean));

  const ENDPOINTS = [
    ["GET", "/api/students", "students.read"], ["POST", "/api/students", "students.create"],
    ["PATCH", "/api/students", "students.update"], ["DELETE", "/api/students", "students.delete"],
    ["GET", "/api/payments", "payments.read"], ["POST", "/api/payments", "payments.create"],
    ["GET", "/api/receipts?id=none", "payments.read"],
    ["GET", "/api/attendance", "attendance.read"], ["POST", "/api/attendance", "attendance.mark"],
    ["GET", "/api/schedules", "schedules.read"], ["POST", "/api/schedules", "schedules.create"], ["DELETE", "/api/schedules", "schedules.delete"],
    ["GET", "/api/notices", "notices.read"], ["POST", "/api/notices", "notices.create"], ["DELETE", "/api/notices", "notices.delete"],
    ["POST", "/api/clubs", "branches.manage"], ["PATCH", "/api/clubs", "branches.manage"], ["DELETE", "/api/clubs", "branches.manage"],
    ["GET", "/api/instructors", "staff.manage"], ["POST", "/api/instructors", "staff.manage"], ["PATCH", "/api/instructors", "staff.manage"], ["DELETE", "/api/instructors", "staff.manage"],
    ["GET", "/api/staff", "staff.manage"], ["DELETE", "/api/staff", "staff.manage"], ["PATCH", "/api/staff/role", "staff.change_role"],
    ["GET", "/api/audit", "audit.read"],
    ["POST", "/api/users/password", "users.reset_password"], ["PATCH", "/api/users/status", "users.set_status"],
    ["GET", "/api/guardians", "guardians.manage"], ["POST", "/api/guardians", "guardians.manage"], ["PATCH", "/api/guardians", "guardians.manage"], ["DELETE", "/api/guardians", "guardians.manage"],
    ["GET", "/api/my-children", "portal.children"],
    ["PUT", "/api/settings", "settings.update"],
    ["POST", "/api/attendance/scan", "attendance.scan"],
    ["GET", "/api/students/qr", "students.read"], ["POST", "/api/students/qr", "students.qr_rotate"],
    ["POST", "/api/admissions", "admissions.create"],
    ["GET", "/api/child-requests", "portal.add_child"], ["POST", "/api/child-requests", "portal.add_child"], ["DELETE", "/api/child-requests", "portal.add_child"],
    ["GET", "/api/child-requests/review", "guardians.manage"], ["PATCH", "/api/child-requests/review", "guardians.manage"],
  ];

  let cells = 0, wrong = [];
  for (const [method, path, perm] of ENDPOINTS) {
    for (const role of ROLES) {
      const r = await call(path, { method, cookie: cookies[role], body: method === "GET" ? undefined : {} });
      const allowed = can(role, perm);
      const ok = allowed ? r.status !== 401 && r.status !== 403 : r.status === 403;
      cells++;
      if (!ok) wrong.push(`${role} ${method} ${path} → ${r.status} (expected ${allowed ? "allowed" : "403"})`);
    }
  }
  check(`RBAC matrix: ${ENDPOINTS.length} endpoints × ${ROLES.length} roles = ${cells} cells match lib/rbac.js`, wrong.length === 0, wrong.slice(0, 6).join(" | "));

  // ── QR attendance ─────────────────────────────────────────────────────
  console.log("\n— QR attendance —");
  const card = await call(`/api/students/qr?id=${stu.data?.id}`, { cookie: A });
  check("QR card issued with secret token (not the id)", card.status === 200 && /\/scan\/[A-Za-z0-9_-]{24}$/.test(card.data?.payload || "") && !card.data.payload.includes(stu.data?.id));
  check("guardian can view own child's QR card", (await call(`/api/students/qr?id=${stu.data?.id}`, { cookie: cookies.guardian })).status === 200);
  const scan1 = await call("/api/attendance/scan", { method: "POST", cookie: cookies.instructor, body: { code: card.data.payload } });
  check("instructor scan marks present (server date)", scan1.status === 200 && scan1.data?.already === false && /^\d{4}-\d{2}-\d{2}$/.test(scan1.data?.date || ""));
  const scan2 = await call("/api/attendance/scan", { method: "POST", cookie: cookies.instructor, body: { code: card.data.payload } });
  check("second scan is idempotent (already)", scan2.status === 200 && scan2.data?.already === true);
  const rec = await call(`/api/attendance?today=1&studentId=${stu.data?.id}`, { cookie: A });
  check("record stored as present via qr", rec.data?.[0]?.status === "present" && rec.data?.[0]?.source === "qr");
  check("old OSS1: cards still scan", (await call("/api/attendance/scan", { method: "POST", cookie: cookies.instructor, body: { code: "OSS1:" + card.data.payload.split("/scan/")[1] } })).data?.already === true);
  check("link with other host but same token still scans", (await call("/api/attendance/scan", { method: "POST", cookie: cookies.instructor, body: { code: "https://example.org/scan/" + card.data.payload.split("/scan/")[1] } })).data?.already === true);
  check("garbage QR rejected", (await call("/api/attendance/scan", { method: "POST", cookie: cookies.instructor, body: { code: "hello world" } })).status === 400);
  check("guardian cannot scan", (await call("/api/attendance/scan", { method: "POST", cookie: cookies.guardian, body: { code: card.data.payload } })).status === 403);
  const otherStu = await call("/api/students", { method: "POST", cookie: A, body: { name: "Other Branch Kid", email: `rbac-o-${t}@local.test`, password: "Rbac-pass-123", guardian: "Parent" } });
  made.students.push(otherStu.data?.id);
  const otherCard = await call(`/api/students/qr?id=${otherStu.data?.id}`, { cookie: A });
  check("other-branch fixture created", !!otherCard.data?.payload);
  check("instructor cannot scan another branch's card", (await call("/api/attendance/scan", { method: "POST", cookie: cookies.instructor, body: { code: otherCard.data?.payload } })).status === 404);
  check("instructor cannot see another branch's card", (await call(`/api/students/qr?id=${otherStu.data?.id}`, { cookie: cookies.instructor })).status === 404);
  check("instructor cannot mark a past date", (await call("/api/attendance", { method: "POST", cookie: cookies.instructor, body: { date: "2026-01-05", records: [{ studentId: stu.data?.id, status: "absent" }] } })).status === 403);
  check("admin can correct a past date", (await call("/api/attendance", { method: "POST", cookie: A, body: { date: "2026-01-05", records: [{ studentId: stu.data?.id, status: "absent" }] } })).status === 200);
  const rot = await call(`/api/students/qr?id=${stu.data?.id}`, { method: "POST", cookie: A });
  check("re-issue cancels old card", rot.status === 200 && (await call("/api/attendance/scan", { method: "POST", cookie: cookies.instructor, body: { code: card.data.payload } })).status === 404);

  // ── Staff admission ──────────────────────────────────────────────────
  let regSeq = 0;
  const uniqReg = () => `2018${String(t).slice(-9).padStart(9, "0")}${String(++regSeq).padStart(4, "0")}`.slice(0, 17);
  const admBody = (gAcc, over = {}) => ({ name: "Admitted Kid", mobile: "01700000000", clubId: club.data?.id, program: "Beginner",
    presentAddress: "House 1, Road 2, Dhaka", sameAsPresent: true, permanentAddress: "House 1, Road 2, Dhaka",
    fatherName: "Father Name", fatherNid: "1234567890", fatherOccupation: "Engineer", fatherOccupationType: "Others", fatherMobile: "01700000001",
    motherName: "Mother Name", motherNid: "6543210987", motherOccupation: "Doctor", motherOccupationType: "Govt.", motherMobile: "01700000002",
    dob: { day: "05", month: "06", year: "2018" }, birthReg: uniqReg(), bloodGroup: "O+", presentSchool: "Test School",
    religion: "ISLAM", gender: "MALE", shift: "MORNING", guardianAccount: gAcc, ...over });
  check("instructor cannot create guardian accounts via admission", (await call("/api/admissions", { method: "POST", cookie: cookies.instructor, body: admBody({ mode: "new", name: "X Y", email: `x-${t}@local.test`, password: "Pass-word-1", relation: "Father" }) })).status === 403);
  const adm = await call("/api/admissions", { method: "POST", cookie: A, body: admBody({ mode: "new", name: "Admit Parent", email: `adm-g-${t}@local.test`, password: "Admit-pass-1", relation: "Father" }) });
  check("admin admission creates student + guardian + QR", adm.status === 201 && !!adm.data?.studentId && /\/scan\//.test(adm.data?.qr || "") && adm.data?.guardian?.created);
  if (adm.data?.studentId) made.students.push(adm.data.studentId);
  if (adm.data?.guardian?.id) made.users.push(adm.data.guardian.id);
  const gl = await login(`adm-g-${t}@local.test`, "Admit-pass-1");
  const kids = await call("/api/my-children", { cookie: gl.cookie });
  check("admitted child appears in guardian portal", kids.data?.children?.some((c) => c.id === adm.data?.studentId));
  const insAdm = await call("/api/admissions", { method: "POST", cookie: cookies.instructor, body: admBody({ mode: "none" }) });
  check("instructor admission pinned to own branch", insAdm.status === 201);
  if (insAdm.data?.studentId) made.students.push(insAdm.data.studentId);

  // ── Admission input validation (each must be REJECTED, nothing created) ──
  const none = { mode: "none" };
  // 8×8 JPEG carrying EXIF text "GPS-SECRET" + an ICC profile (made once with sharp).
  const JPG = "/9j/4QDURXhpZgAASUkqAAgAAAAHABIBAwABAAAAAQAAABoBBQABAAAAYgAAABsBBQABAAAAagAAACgBAwABAAAAAgAAABMCAwABAAAAAQAAAJiCAgALAAAAcgAAAGmHBAABAAAAfgAAAAAAAAA4YwAA6AMAADhjAADoAwAAR1BTLVNFQ1JFVAAABgAAkAcABAAAADAyMTABkQcABAAAAAECAwAAoAcABAAAADAxMDABoAMAAQAAAP//AAACoAQAAQAAAAgAAAADoAQAAQAAAAgAAAAAAAAA/+IB8ElDQ19QUk9GSUxFAAEBAAAB4GxjbXMEIAAAbW50clJHQiBYWVogB+IAAwAUAAkADgAdYWNzcE1TRlQAAAAAc2F3c2N0cmwAAAAAAAAAAAAAAAAAAPbWAAEAAAAA0y1oYW5keem/Vlo+AbaDI4VVRvdPqgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAKZGVzYwAAAPwAAAAkY3BydAAAASAAAAAid3RwdAAAAUQAAAAUY2hhZAAAAVgAAAAsclhZWgAAAYQAAAAUZ1hZWgAAAZgAAAAUYlhZWgAAAawAAAAUclRSQwAAAcAAAAAgZ1RSQwAAAcAAAAAgYlRSQwAAAcAAAAAgbWx1YwAAAAAAAAABAAAADGVuVVMAAAAIAAAAHABzAFIARwBCbWx1YwAAAAAAAAABAAAADGVuVVMAAAAGAAAAHABDAEMAMAAAWFlaIAAAAAAAAPbWAAEAAAAA0y1zZjMyAAAAAAABDD8AAAXd///zJgAAB5AAAP2S///7of///aIAAAPcAADAcVhZWiAAAAAAAABvoAAAOPIAAAOPWFlaIAAAAAAAAGKWAAC3iQAAGNpYWVogAAAAAAAAJKAAAA+FAAC2xHBhcmEAAAAAAAMAAAACZmkAAPKnAAANWQAAE9AAAApb/9sAQwAGBAUGBQQGBgUGBwcGCAoQCgoJCQoUDg8MEBcUGBgXFBYWGh0lHxobIxwWFiAsICMmJykqKRkfLTAtKDAlKCko/9sAQwEHBwcKCAoTCgoTKBoWGigoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgo/8AAEQgACAAIAwEiAAIRAQMRAf/EABUAAQEAAAAAAAAAAAAAAAAAAAAG/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/EABUBAQEAAAAAAAAAAAAAAAAAAAYH/8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAwDAQACEQMRAD8AgAFODn//2Q==";
  const jpgBuf = Buffer.from(JPG, "base64");
  const asJpg = (buf) => "data:image/jpeg;base64," + buf.toString("base64");
  const giant = Buffer.from(jpgBuf); { const k = giant.indexOf(Buffer.from([0xff, 0xc0])); giant.writeUInt16BE(60000, k + 5); giant.writeUInt16BE(60000, k + 7); }
  const PNG_SIG = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";
  const bad = [
    ["HTML/script in name", { name: "<script>alert(1)</script>" }],
    ["bidi override in name", { name: "Kid‮gnp.exe" }],
    ["emoji/symbols in name", { name: "Kid 😀 {x}" }],
    ["non-BD mobile", { mobile: "12345" }],
    ["letters in mobile", { mobile: "0171234567a" }],
    ["short NID", { fatherNid: "12345" }],
    ["11-digit NID", { motherNid: "12345678901" }],
    ["short birth reg", { birthReg: "2018123" }],
    ["HTML in address", { presentAddress: "House 1 <img src=x onerror=alert(1)>" }],
    ["formula-ish school", { presentSchool: "=HYPERLINK(\"http://x\")" }],
    ["blood group not in list", { bloodGroup: "Z+" }],
    ["31 February", { dob: { day: "31", month: "02", year: "2018" } }],
    ["day 00", { dob: { day: "00", month: "02", year: "2018" } }],
    ["future birth year", { dob: { day: "01", month: "01", year: String(new Date().getFullYear() + 1) } }],
    ["age under 2", { dob: { day: "01", month: "01", year: String(new Date().getFullYear()) } }],
    ["unknown field (mass assignment)", { role: "admin" }],
    ["object instead of string", { name: { $ne: "" } }],
    ["SVG photo", { photo: "data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=" }],
    ["photo bytes don't match type", { photo: "data:image/jpeg;base64," + PNG_SIG }],
    ["PNG photo (JPEG only)", { photo: "data:image/png;base64," + PNG_SIG }],
    ["HTML disguised as JPEG", { photo: asJpg(Buffer.from("<html><script>alert(1)</script></html>".repeat(5))) }],
    ["JPEG header + HTML body", { photo: asJpg(Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.from("<script>alert(1)</script>".repeat(10))])) }],
    ["truncated JPEG (no end)", { photo: asJpg(jpgBuf.subarray(0, jpgBuf.length - 12)) }],
    ["decompression bomb (60000×60000)", { photo: asJpg(giant) }],
    ["bad base64 in photo", { photo: "data:image/jpeg;base64,@@@@" }],
    ["guardian name with HTML", {}, { mode: "new", name: "<b>x</b>", email: `bad-${t}@local.test`, password: "Admit-pass-1", relation: "Father" }],
    ["guardian bad phone", {}, { mode: "new", name: "Good Name", email: `bad2-${t}@local.test`, phone: "999", password: "Admit-pass-1", relation: "Father" }],
    ["guardian extra field", {}, { mode: "new", name: "Good Name", email: `bad3-${t}@local.test`, password: "Admit-pass-1", relation: "Father", role: "admin" }],
  ];
  for (const [label, over, g] of bad) {
    const res = await call("/api/admissions", { method: "POST", cookie: A, body: admBody(g || none, over) });
    check(`admission rejects ${label}`, res.status === 400, `status ${res.status}`);
    if (res.data?.studentId) made.students.push(res.data.studentId);
  }
  const big = await fetch(BASE + "/api/admissions", { method: "POST", headers: { "Content-Type": "application/json", Origin: BASE, Cookie: A }, body: JSON.stringify(admBody(none, { photo: "data:image/png;base64," + "A".repeat(800_000) })) });
  check("admission rejects an oversized body (413)", big.status === 413, `status ${big.status}`);
  const form = await fetch(BASE + "/api/admissions", { method: "POST", headers: { "Content-Type": "text/plain", Origin: BASE, Cookie: A }, body: JSON.stringify(admBody(none)) });
  check("admission rejects non-JSON content type (415)", form.status === 415, `status ${form.status}`);
  // Accepted + normalised: Bangla name, Bangla digits / +88 / dashes in phone, spaces collapsed, invisible chars stripped.
  const okReg = uniqReg();
  const good = await call("/api/admissions", { method: "POST", cookie: A, body: admBody(none, { name: "  আরিফ   Rahman​ ", mobile: "+880 1712-345678", fatherMobile: "০১৭১২৩৪৫৬৭৮", birthReg: okReg,
    photo: asJpg(Buffer.concat([jpgBuf, Buffer.from("<script>alert('polyglot')</script>")])) }) });
  check("admission accepts Bangla name + Bangla/+88 phone numbers", good.status === 201, `status ${good.status} ${JSON.stringify(good.data?.fields || good.data?.error || "")}`);
  if (good.data?.studentId) {
    made.students.push(good.data.studentId);
    const st = await call(`/api/students?id=${good.data.studentId}`, { cookie: A });
    const row = Array.isArray(st.data) ? st.data[0] : st.data;
    const stored = Buffer.from(String(row?.photo || "").split(",")[1] || "", "base64");
    check("photo: EXIF/GPS metadata stripped", stored.length > 100 && !stored.includes("GPS-SECRET") && !stored.includes("Exif"));
    check("photo: data hidden after the image removed", !stored.includes("<script>") && stored[stored.length - 2] === 0xff && stored[stored.length - 1] === 0xd9);
    check("admission stores normalised values", row?.name === "আরিফ Rahman" && row?.phone === "01712345678", `${row?.name}|${row?.phone}`);
  }
  check("duplicate birth registration rejected (409)", (await call("/api/admissions", { method: "POST", cookie: A, body: admBody(none, { birthReg: okReg }) })).status === 409);
  const inactiveClub = await call("/api/clubs", { method: "POST", cookie: A, body: { name: `Closed ${t}`, location: "Nowhere" } });
  if (inactiveClub.data?.id) {
    made.clubs.push(inactiveClub.data.id);
    await call("/api/clubs", { method: "PATCH", cookie: A, body: { id: inactiveClub.data.id, status: "inactive" } });
    check("admission into an inactive branch rejected", (await call("/api/admissions", { method: "POST", cookie: A, body: admBody(none, { clubId: inactiveClub.data.id }) })).status === 400);
  }

  // ── Guardian "add another child" requests: broken access control ─────
  console.log("\n— guardian add-child requests —");
  const g2 = await call("/api/guardians", { method: "POST", cookie: A, body: { name: "RBAC Guardian Two", email: `rbac-g2-${t}@local.test`, password: "Rbac-pass-123", children: [] } });
  made.users.push(g2.data?.userId);
  const G1 = cookies.guardian;
  const G2 = (await login(`rbac-g2-${t}@local.test`, "Rbac-pass-123")).cookie;
  check("second guardian signed in (else the IDOR checks below prove nothing)", !!G2 && !!G1);
  const tagLetters = String(t).slice(-5).replace(/\d/g, (n) => "abcdefghij"[n]);
  const kidName = (k) => `Request Kid ${k} ${tagLetters}`;
  const reqBody = (over = {}) => { const b = admBody(none, over); delete b.guardianAccount; return { ...b, relation: "Father", agree: true }; };
  const reqs = (cookie) => call("/api/child-requests", { cookie }).then((r) => (Array.isArray(r.data) ? r.data : []));
  const decide = (id, action, cookie = A, extra = {}) => call("/api/child-requests/review", { method: "PATCH", cookie, body: { id, action, ...extra } });
  const studentsNamed = async (name) => ((await call(`/api/students?search=${encodeURIComponent(name)}`, { cookie: A })).data || []).length;

  const childrenBefore = (await call("/api/my-children", { cookie: G1 })).data?.children?.length;
  const regA = uniqReg();
  const r1 = await call("/api/child-requests", { method: "POST", cookie: G1, body: reqBody({ name: kidName("Alpha"), birthReg: regA }) });
  check("guardian can send an add-child request", r1.status === 201 && !!r1.data?.id, `status ${r1.status} ${JSON.stringify(r1.data?.fields || r1.data?.error || "")}`);
  check("a pending request links and creates nothing", (await call("/api/my-children", { cookie: G1 })).data?.children?.length === childrenBefore && (await studentsNamed(kidName("Alpha"))) === 0);
  const g1List = await reqs(G1);
  check("guardian sees own request, without NID / birth reg / parents", g1List.some((r) => r.id === r1.data?.id && r.status === "pending") && !JSON.stringify(g1List).match(/Nid|birthReg|fatherName/));
  check("IDOR: another guardian can't see it", !(await reqs(G2)).some((r) => r.id === r1.data?.id));
  check("IDOR: another guardian can't withdraw it (404)", (await call(`/api/child-requests?id=${r1.data?.id}`, { method: "DELETE", cookie: G2 })).status === 404);
  for (const [label, over] of [["guardianId", { guardianId: g2.data?.userId }], ["status", { status: "approved" }], ["studentId", { studentId: stu.data?.id }],
    ["login fields", { email: `x-${t}@local.test`, password: "Pass-word-12" }], ["photo", { photo: "data:image/jpeg;base64,/9j/" }], ["role", { role: "admin" }]]) {
    const b = { ...reqBody({ name: kidName("Zulu") }), ...over };
    check(`request refuses ${label} (mass assignment)`, (await call("/api/child-requests", { method: "POST", cookie: G2, body: b })).status === 400);
  }
  check("request refuses an unknown relation", (await call("/api/child-requests", { method: "POST", cookie: G2, body: { ...reqBody({ name: kidName("Zulu") }), relation: "Admin" } })).status === 400);
  check("same child twice while pending → 409", (await call("/api/child-requests", { method: "POST", cookie: G1, body: reqBody({ name: kidName("Alpha"), birthReg: regA }) })).status === 409);
  const evil = await fetch(BASE + "/api/child-requests", { method: "POST", headers: { "Content-Type": "application/json", Origin: "https://evil.example", Cookie: G1 }, body: JSON.stringify(reqBody({ name: kidName("Xray") })) });
  check("cross-site request refused (403)", evil.status === 403);
  check("guardian can't approve own request (403)", (await decide(r1.data?.id, "approve", G1)).status === 403);
  check("instructor can't approve (403)", (await decide(r1.data?.id, "approve", cookies.instructor)).status === 403);
  check("instructor can't list requests (403)", (await call("/api/child-requests/review", { cookie: cookies.instructor })).status === 403);
  check("student can't send requests (403)", (await call("/api/child-requests", { method: "POST", cookie: cookies.student, body: reqBody({ name: kidName("Yankee") }) })).status === 403);
  check("admin can't send requests (not a guardian, 403)", (await call("/api/child-requests", { method: "POST", cookie: A, body: reqBody({ name: kidName("Yankee") }) })).status === 403);

  const review = await call("/api/child-requests/review", { cookie: A });
  check("admin sees the pending request with its details", !!review.data?.pending?.some((r) => r.id === r1.data?.id && r.data?.birthReg === regA && r.duplicate === null));
  const ap = await decide(r1.data?.id, "approve");
  check("admin approval creates the student", ap.status === 200 && !!ap.data?.studentId, `status ${ap.status} ${ap.data?.error || ""}`);
  if (ap.data?.studentId) made.students.push(ap.data.studentId);
  check("approved child appears in the guardian portal", !!(await call("/api/my-children", { cookie: G1 })).data?.children?.some((c) => c.id === ap.data?.studentId));
  check("approved child stays invisible to other guardians (404)", (await call(`/api/students?id=${ap.data?.studentId}`, { cookie: G2 })).status === 404);
  check("a reviewed request can't be approved again (409)", (await decide(r1.data?.id, "approve")).status === 409);
  check("…or rejected afterwards (409)", (await decide(r1.data?.id, "reject")).status === 409);
  check("…or withdrawn by the guardian (404)", (await call(`/api/child-requests?id=${r1.data?.id}`, { method: "DELETE", cookie: G1 })).status === 404);

  const r2 = await call("/api/child-requests", { method: "POST", cookie: G1, body: reqBody({ name: kidName("Bravo") }) });
  const both = await Promise.all([decide(r2.data?.id, "approve"), decide(r2.data?.id, "approve")]);
  const wins = both.filter((p) => p.status === 200);
  for (const w of wins) made.students.push(w.data.studentId);
  check("double approval at the same moment: one wins, the other 409", wins.length === 1 && both.some((p) => p.status === 409), both.map((p) => p.status).join("/"));
  check("double approval creates exactly one student", (await studentsNamed(kidName("Bravo"))) === 1);

  const r3 = await call("/api/child-requests", { method: "POST", cookie: G1, body: reqBody({ name: kidName("Charlie") }) });
  check("admin can reject with a reason", (await decide(r3.data?.id, "reject", A, { note: "Bring the birth certificate" })).status === 200);
  check("guardian sees the rejection and its reason", (await reqs(G1)).some((r) => r.id === r3.data?.id && r.status === "rejected" && r.note === "Bring the birth certificate"));
  check("a rejected request creates no student", (await studentsNamed(kidName("Charlie"))) === 0);

  const r4 = await call("/api/child-requests", { method: "POST", cookie: G1, body: reqBody({ name: kidName("Delta") }) });
  check("guardian can withdraw own pending request", (await call(`/api/child-requests?id=${r4.data?.id}`, { method: "DELETE", cookie: G1 })).status === 200);
  check("a withdrawn request is gone", !(await reqs(G1)).some((r) => r.id === r4.data?.id));

  const r5 = await call("/api/child-requests", { method: "POST", cookie: G1, body: reqBody({ name: kidName("Echo"), birthReg: regA }) });
  check("no oracle: guardian isn't told a number belongs to a student", r5.status === 201);
  const flagged = (await call("/api/child-requests/review", { cookie: A })).data?.pending?.find((r) => r.id === r5.data?.id);
  check("admin sees it flagged as an existing student", flagged?.duplicate?.id === ap.data?.studentId);
  check("approving an existing student's number is refused (409)", (await decide(r5.data?.id, "approve")).status === 409);

  const capStatus = [];
  for (const k of ["Ca", "Cb", "Cc", "Cd", "Ce", "Cf"]) capStatus.push((await call("/api/child-requests", { method: "POST", cookie: G2, body: reqBody({ name: kidName(k) }) })).status);
  check("at most 5 pending requests per guardian", capStatus.slice(0, 5).every((s) => s === 201) && capStatus[5] === 429, capStatus.join(","));
  const g2Req = (await call("/api/child-requests/review", { cookie: A })).data?.pending?.find((r) => r.guardian.id === g2.data?.userId);
  await call("/api/users/status", { method: "PATCH", cookie: A, body: { userId: g2.data?.userId, active: false } });
  check("can't approve for a deactivated guardian (409)", (await decide(g2Req?.id, "approve")).status === 409);
  check("deactivated guardian's session is dead", (await call("/api/child-requests", { cookie: G2 })).status === 401);

  // cleanup
  for (const s of made.students) if (s) await call(`/api/students?id=${s}`, { method: "DELETE", cookie: A });
  for (const u of made.users) if (u) { await call(`/api/guardians?userId=${u}`, { method: "DELETE", cookie: A }); await call(`/api/staff?userId=${u}`, { method: "DELETE", cookie: A }); }
  for (const c of made.clubs) if (c) await call(`/api/clubs?id=${c}`, { method: "DELETE", cookie: A });
  console.log("cleanup RBAC fixtures done");
}

console.log(failures ? `\n${failures} check(s) FAILED` : "\nAll security checks passed");
process.exit(failures ? 1 : 0);
