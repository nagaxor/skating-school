# Detailed reference (read the relevant section only when working on that area)

## 1. What this project is

**Online Skating School**: a management app for a roller-skating academy in Bangladesh.
It covers students, instructors, branches ("clubs"), attendance, fees/payments, receipts, schedules, notices, public online admission, and staff/roles. It's installable as a PWA, and the currency/payment methods are local (cash, bKash, Nagad, Rocket, bank transfer).

Production target is **Vercel + Neon PostgreSQL**. There is **no demo data**; the first admin is created with a bootstrap script.

## 2. Tech stack

| Layer | Tech | Version |
|---|---|---|
| Framework | Next.js (App Router), JavaScript (no TS) | 15.5.22 |
| UI | React, Tailwind CSS 3 (`darkMode: class`) | 19.2.8 / 3.4.17 |
| DB / ORM | PostgreSQL (Neon in prod), Prisma | Prisma 6.19.2 |
| Auth | JWT (`jose`, HS256) in HTTP-only cookie `oss-token`, 12h session; `bcryptjs` hashing | |
| Validation | Zod 4 (`src/lib/validation.js`) | 4.1.5 |
| Lint | ESLint 9 flat config + `next/core-web-vitals` | |
| Analytics | `@vercel/analytics`, `@vercel/speed-insights` are **installed but not rendered anywhere** (see backlog) | |
| Node | `.nvmrc` = 20; engines `>=20.9.0` (local machine runs Node 24, which works) | |

Path alias: `@/*` → `src/*` (jsconfig.json).

## 3. Architecture map

```
src/
  middleware.js          Cookie-presence gate for /dashboard/* and /api/*; public: POST/DELETE /api/auth,
                         GET /api/health, POST /api/admission, GET /api/clubs. Full JWT check happens in API layer.
  lib/
    auth.js              sign/verify JWT, set/remove cookie, json()/401/403 helpers
    access.js            getAuthContext() (re-loads user from DB each request; DB errors → null → 401),
                         requireContext(roles), assertSameOrigin(request)  ← call on every state-changing route
    db.js                Prisma singleton
    validation.js        All Zod schemas. passwordSchema = policy for NEW passwords (8+, letter+number, ≤72 bytes for bcrypt);
                         login uses a loose schema. photoDataUrlSchema = JPEG only, rebuilt (staff admission only).
    security.js          clientIp(request), audit({actorId,action,target,meta,request}) (never throws),
                         LOCKOUT policy (5 failures → 15 min), initialsOf(name)
    rate-limit.js        In-memory bucket limiter (per process!)
    api.js               Client fetch wrapper (redirects to /login on 401)
    auth-context.js      Client AuthProvider/useAuth
    theme-context.js     Dark mode (localStorage key `oss-theme`)
  components/
    ui.js                Shared UI kit + `cx` class tokens: Badge, Avatar, StatCard, PageHeader, ModalShell (ESC closes),
                         ConfirmDialog (use instead of window.confirm), Toast (auto-dismiss), SearchInput, Spinner, EmptyState
    Brand.js             LogoMark / Logo / Wordmark + RinkLines motif (SVG; uses useId for unique gradient ids)
    DashboardShell.js    Sidebar, top bar, mobile tab bar + "More" sheet, Ctrl/Cmd+K command palette
    CommandPalette.js    Palette UI (items = nav + quick actions, filtered by role)
    AccountActions.js    ResetPasswordModal, generatePassword(), strongPassword(), PASSWORD_HINT
    GuardianHome.js      Guardian portal home (child cards) + useMyChildren() hook, TODAY status map
    AttendanceGrid.js    12-week Sat→Fri attendance grid + recent list (staff student page + guardian child page)
    SiteShell.js         Public-site chrome: dark nav (all 6 pages from NAV; active = lime underline; mobile menu < lg),
                         Previous/Next Pager above the footer (driven by NAV order; the last page links to /admission), footer, mobile CTA bar,
                         PageHero, Section, SectionHead, CtaBand, `dark` class tokens. ALL public pages use the dark look.
    site/*Content.js     Home/Programs/Why/Branches/Faq page bodies + PortalPreview (client components)
    BranchView.js        Full-page branch view for /dashboard/branches/[id]: motion-graphics hero (self-drawing rink .mg-draw, lapping
                         skater via SVG animateMotion, letter-by-letter name .mg-letter, count-ups, program donut, coaches) + roster
                         (search, program filter, cascading .mg-card student cards → student profile). Classes in globals.css.
    Icons.js, PWARegister.js
  lib/fees.js            PROGRAM_FEES (Beginner 2000 / Intermediate 2500 / Advanced 3000) + balanceHistory() (≤12 months, paid/partial/due
                         by matching monthly_fee payments to "Month YYYY" labels)
  lib/site-content.js    Public copy: CONTACT, STATS, PROGRAMS, INCLUDED, FEATURES, STEPS, FAQ, CHECKLIST, NAV (edit text here;
                         NAV order = menu order = Previous/Next order; add a page by adding it to NAV)
  lib/csv.js             downloadCsv(filename, rows, columns): client CSV export, formula-injection safe, UTF-8 BOM
  app/
    page.js              Public home (hero, stats, explore cards, admission steps, CTA)
    programs/, why-us/, branches/, how-to-join/, faq/   Separate public pages (server page.js = metadata; content in components/site/*).
                         branches/ reads active clubs from the DB per request (force-dynamic).
    login/, admission/   Public pages (admission = long public application form, NO photo; branch required)
    dashboard/           Authenticated area: activity (admin audit log), attendance, branches (+ branches/[id] full page), children/[id] (guardian),
                         guardians (admin), fees, notices,
                         payment-history ("Fee Tracker"), profile ("Profile & Security"), receipt/[id], reports,
                         schedule, settings, staff, students, students/[id]
    api/<resource>/route.js   admission, attendance, audit, auth(+password, +sessions), clubs, health,
                              instructors, notices, payments, receipts, schedules, settings, staff(+role),
                              students, users/status, users/password, guardians (admin), my-children (guardian),
                              child-requests (guardian: own add-child requests) + child-requests/review (admin)
prisma/
  schema.prisma          Models: User(role admin|instructor|student), Instructor, Student, Club, Attendance,
                         Payment, Schedule, Notice, Setting, AuditLog, GuardianLink (guardian User ↔ Student, many-to-many, relation),
                         ChildRequest (guardian's "add another child" request: pending | approved | rejected; form in `data` Json)
  migrations/            0001_init, 0002_student_admission_details, 20261114160022_security_hardening, *_guardian_portal
  bootstrap-admin.mjs    Creates/resets one admin from ADMIN_EMAIL/ADMIN_NAME/ADMIN_PASSWORD (≥12 chars)
scripts/localdb.py       Local isolated Postgres manager (see §4)
scripts/security-smoke.mjs  E2E security test against the running local app (`npm run test:security`)
```

### RBAC (READ before touching any API or page): two layers, both required
- **Layer 1, PERMISSION:** `src/lib/rbac.js` is the ONLY place that says which role may do what (ROLES, PERMISSIONS with labels and scope notes,
  ROLE_PERMISSIONS, ROUTE_PERMISSIONS for dashboard pages). APIs call `requirePermission(ctx, "payments.create")` (lib/access.js).
  The menu (`visible()` in DashboardShell), the page guard (`canAccessPath` → "No access" screen), the buttons (`can(user.role, perm)`),
  the **Roles & Access** page (/dashboard/roles) and the automated matrix test ALL read this file.
- **Layer 2, SCOPE:** `studentScope(ctx)` (admin {} · instructor own club · student self · guardian linked children · unknown role → nothing)
  and `visibleClubIds(ctx)`. Pattern: `db.student.findFirst({ where: { id, ...studentScope(ctx) } })`, and filters only NARROW the scope.
  Out-of-scope records → **404** (ids can't be probed). Some scope rules are extra checks in routes (e.g. instructors delete only their own notices).
- **Never** gate on roles ad hoc (`role === "admin"` → allow, or `role === "student"` → deny). The old helpers isStaff/isAdmin/requireContext
  were removed on purpose. Checking the TARGET user's role for business rules (e.g. "can't remove the last admin") is fine.
- **Deny by default:** an unknown role, unknown permission, or unlisted dashboard path → no access.
- **Adding a feature:** add a permission to PERMISSIONS → grant it in ROLE_PERMISSIONS → use requirePermission in the route → add the route
  to ROUTE_PERMISSIONS if it's a page → add the endpoint to the ENDPOINTS list in scripts/security-smoke.mjs.
- Linking a guardian to a child grants data access, so only `guardians.manage` (admin) can do it. A guardian's own
  "add another child" request (`portal.add_child`) creates nothing until an admin approves it (see 4b).
- `portal.children` / `portal.add_child` are guardian-only: admins get every permission EXCEPT these (`GUARDIAN_ONLY` in rbac.js).

### API route pattern (follow this for new routes)
1. `if (!assertSameOrigin(request)) return json({error:"Invalid origin"},403)` for POST/PUT/PATCH/DELETE
2. `const ctx = await getAuthContext(); { const denied = requirePermission(ctx, "x.y"); if (denied) return denied; }`
3. Parse the body with a Zod schema from `validation.js` (`safeParse`, then 400 on failure)
4. Scope the data: **instructors → only their club; students → only their own records**
5. Return through `json(...)` (sets `Cache-Control: no-store`)
6. For any create/update/delete of money, people, roles, or settings, call `await audit({...})` from `lib/security.js`

### Security model (keep it intact)
- Roles: `admin` (everything), `instructor` (own club), `student` (self only), `guardian` (read-only: linked children only, via `GuardianLink`).
- CSP and security headers are in `next.config.js`. Adding any external script/CDN means updating the CSP.
- Public admission is rate-limited and can create only `student` users.
- **Session revocation:** every JWT has `sv` = `User.sessionVersion`, which `getAuthContext()` checks.
  Bumping `sessionVersion` kills all of that user's sessions. It is bumped on: password change (current device gets a new cookie),
  admin password reset, deactivation, role change, and "sign out everywhere" (`DELETE /api/auth/sessions`).
  `signToken(user)` takes the user ROW (it reads `sessionVersion`), not a hand-built payload.
- **Login:** a generic error for an unknown email or a wrong password; a dummy bcrypt compare for unknown emails (no timing leak);
  per-account lockout stored in the DB (`failedLogins`, `lockedUntil`) → 423; plus a per-IP in-memory limit (20 per 15 min).
- **Accounts:** admins can (de)activate any account and reset passwords (`/api/users/status`, `/api/users/password`);
  instructors can (de)activate only students in their own branch. Self-changes and removing the last admin are blocked.
- **Audit log:** `AuditLog` table (actor is SetNull on user delete). Admins read it via `GET /api/audit?cursor=&action=`.
- Dashboard layout uses `getAuthContext()`, so revoked or deactivated sessions can't render pages either.
- Headers: CSP (+ object-src none, upgrade-insecure-requests in prod), COOP/CORP same-origin, HSTS in prod.
  CSP still needs `'unsafe-inline'` for scripts (Next inline runtime + theme script). Nonce-based CSP is in the backlog.

## 4. Local environment (isolated, nothing installed system-wide)

**How it's isolated:**
- **Database:** real PostgreSQL **16.2** binaries from the `pgserver` pip package, inside a project-local
  **Python 3.12 venv at `.venv/`** (created with `uv`, because pgserver has no Windows wheel for Python 3.13).
  Data lives in **`.localdb/`** (gitignored), listens on **127.0.0.1:5433** only.
  It is completely separate from Neon production.
- **App:** Node deps live in `node_modules/` (project-local).
- **Config:** `.env` (gitignored) is generated by `localdb.py setup` and points at the local DB with a random local `JWT_SECRET`.

Local DB credentials (local only): user `skating`, password `skating_local`, db `skating_school`.
`DATABASE_URL=postgresql://skating:skating_local@127.0.0.1:5433/skating_school?schema=public`

### Daily use
```powershell
npm run local:dev          # starts local Postgres (if stopped) + next dev → http://localhost:3000
npm run local:db:stop      # stop Postgres when done
npm run local:db:status
npm run local:db:psql      # SQL shell
npx prisma studio          # GUI for the DB
```
Reset all local data: `.venv\Scripts\python.exe scripts/localdb.py reset`, then run setup again.

### Fresh machine / rebuild from scratch
```powershell
# 1) Python venv with Python 3.12 (uv downloads 3.12 privately)
python -m pip install --user uv          # or any way of getting uv
uv venv .venv --python 3.12
uv pip install --python .venv\Scripts\python.exe -r requirements-dev.txt
# 2) DB + .env
npm run local:db:setup
# 3) App
npm ci
npx prisma migrate deploy
$env:ADMIN_EMAIL="admin@local.test"; $env:ADMIN_NAME="Local Admin"; $env:ADMIN_PASSWORD="<12+ chars>"
npm run db:bootstrap-admin
npm run dev
```

Local admin login: `admin@local.test` (password was given to the owner at setup and isn't stored here;
to reset it, re-run `db:bootstrap-admin` with a new password).

### Verifying a change
- `npm run lint` (baseline: 0 errors, 1 warning in eslint.config.mjs)
- `npm run build`
- `curl http://localhost:3000/api/health` → `{"status":"ok","database":"ok"}`
- Manually smoke-test login, attendance, payment → receipt, admission, and role restrictions.
- `ADMIN_EMAIL=... ADMIN_PASSWORD=... npm run test:security`: 49 checks, including the **RBAC matrix** (34 endpoints × 4 roles = 136 cells,
  read from lib/rbac.js; empty bodies, so nothing is changed) and **guardian IDOR isolation**
  (guardian A vs B across students, payments, attendance, receipts, plus every mutation and admin endpoint) (local only; it refuses a non-localhost URL).
  It creates and deletes a temporary instructor. Run it after touching auth/access/API code.
- There are no unit tests yet.

## 4b. Branches & guardian portal
- Real branches: **Uttara, Bashundhara, Aftab Nagar, Gulshan** (they exist in the local DB; in production an admin creates them under Branches).
- Renaming a branch also updates notices whose `audience` is the old name (notices target branches by name).
- **Guardian portal:** the admin creates a guardian on the Guardians page (login email + temporary password) and links children
  (Father / Mother / Guardian). The guardian signs in at /login and sees "My Children": per child, today's status
  (in class / absent / not marked yet / no class), this month's attendance, next class, and the outstanding balance.
  `/dashboard/children/[id]` has tabs for Attendance (12 weeks), Balance (month by month), Receipts and Classes. Guardians can also see
  Fees (their children's receipts), Schedule and Notices (their children's branches) and Profile. Read-only, except add-child requests (below).
- `/api/my-children` deliberately omits NID / birth-registration numbers.
- Local sample guardians: `guardian1@local.test` (2 children), `guardian2@local.test` (2), `guardian3@local.test` (1); password `Guardian-pass-1`.
- Online admission now creates the guardian account automatically (see 4b2).
- **Add another child (2026-12-13):** portal home "Add another child" → `/dashboard/children/new` (`AdmissionForm mode="guardian"`: no login
  fields, no photo, relation Father/Mother/Guardian, "Copy from <sibling>" fills address + parents from the guardian's own child).
  `POST /api/child-requests` stores a **ChildRequest** only: no Student, no GuardianLink, so it grants nothing. guardianId always comes from the
  session; `childRequestSchema` is `.strict()` (guardianId/status/studentId/email/photo → 400). Caps: 5 pending per guardian (DB), 10 valid
  submissions/hour (memory). It never says whether a birth-reg number belongs to an existing student (no oracle); the admin sees that flag.
  Guardians list (`GET`, no NID/birth-reg in the response) and withdraw (`DELETE ?id=`, own + pending only, else 404) their requests.
- **Review (admin, `guardians.manage`):** Guardians page → "Requests to add a child" → Review (all details, branch + program) → Approve / Reject
  (reason shown to the guardian). `PATCH /api/child-requests/review` re-validates the stored form, refuses an existing birth-reg (409; use "Link
  child") or a deactivated guardian (409), then `createAdmission(..., { onCreated })` creates the student + link AND flips the request
  `pending → approved` in ONE transaction (`updateMany where status=pending`), so a double approval creates one student and the other gets 409.
- **Admin adds directly:** Guardians page → a guardian's "New admission" → `/dashboard/admissions/new?guardian=<id>` (staff form with
  "Link existing guardian" pre-selected; the server re-checks the guardian). "Link child" still links an existing student.

## 4b2. Admissions, QR cards & scan attendance (2026-11-15)
- **Admission creates a GUARDIAN login, not a student login.** `lib/admission.js` `createAdmission()` is shared by:
  - Public `/admission` (`POST /api/admission`): the form's email and password become the parent's guardian account, linked to the child, and the
    parent is signed in. An already-registered email → 409 (never silently link to an existing account).
  - Staff `/dashboard/admissions/new` (`POST /api/admissions`, perm `admissions.create`): same form via `components/AdmissionForm.js`
    `mode="staff"` (photo optional), with a last step "Guardian portal": create new / link existing / skip. Creating or linking needs
    `guardians.manage` (admin). Instructors admit into their own branch with mode none. The success screen shows guardian credentials once + the QR card.
  - Student users get a placeholder email `student.<hex>@no-login.invalid` + a random password (children don't sign in). The UI hides those emails.
- **QR cards:** `Student.qrToken` (random 144-bit, base64url, unique) + `qrIssuedAt`. The QR encodes a **link** `<NEXT_PUBLIC_APP_URL>/scan/<token>` (so any phone camera can open it; plain text made phone cameras say
  "no usable data found"), NEVER the id. `parseQr` also accepts old `OSS1:<token>` cards, a bare token, and `/scan/<token>` links on any host.
  `/scan/[token]` (public) → `/dashboard/scan/[token]` (perm `attendance.scan`), which marks the student present and shows a big result card.
  Signed out → middleware sends you to `/login?next=<path>` and login returns there (only `/dashboard...` paths are allowed, so there's no open redirect).
  Printed cards only work from a phone camera if NEXT_PUBLIC_APP_URL was the real https origin when they were printed. Created lazily
  (`ensureTokens`) or at admission. `GET /api/students/qr?id=|?club=` (scoped like students.read; guardians see their own children's cards),
  `POST /api/students/qr?id=` re-issues (perm `students.qr_rotate`), which cancels the old card. QR images are rendered in the browser with
  `qrcode` (`components/QrCard.js`, printable card). Pages: student detail "QR card" button (QrCardModal), guardian child page "Attendance QR card",
  `/dashboard/students/qr-cards` (print a branch's cards; print CSS `.qr-sheet` in globals.css).
- **Scan attendance:** `POST /api/attendance/scan {code}` (perm `attendance.scan`, scope-checked, 240/min per user). The **date is always the
  server's today in Asia/Dhaka** (`todayDhaka()` in lib/qr.js); upsert present, `source:"qr"`, `scannedAt`; idempotent (`already:true`); audited.
  An out-of-scope card → 404. UI: the Attendance page "Scan QR" tab (`components/QrScanner.js`: camera + `jsqr`, ~8 fps, USB-scanner/typed input,
  beep + vibration, per-card 4s de-dupe, "Just scanned" / "Not here yet").
- **Manual attendance is today-only** unless `attendance.backdate` (admin): the server rejects other dates with 403; the instructor UI shows
  "Date is set automatically". Attendance rows carry `source` (manual|qr).
- Camera: Permissions-Policy `camera=(self)` in next.config.js (it was `camera=()`, which blocked getUserMedia).
- Packages added with owner approval: `qrcode@1.5.4`, `jsqr@1.4.0`.
- Verified: security smoke 66/66 (68 after the 2026-12-05 QR-link change) (incl. scan scope, idempotency, re-issue, today-only, admission guardian rules); a real camera test (headless
  Chrome with a fake camera feed of a QR card → student marked present); public admission → guardian portal; `npm run build` OK.
- Local migration note: `prisma migrate dev` is interactive (fails in this terminal) → generate SQL with `prisma migrate diff --from-migrations
  ... --shadow-database-url postgresql://skating:skating_local@127.0.0.1:5433/skating_shadow --script` into a new migration folder, then
  `prisma migrate deploy`. The shadow DB `skating_shadow` exists locally.

## 4c. SEO
- `lib/seo.js`: SITE_URL (from **NEXT_PUBLIC_APP_URL**, which MUST be the real https origin in production *before the build*: robots,
  sitemap and canonicals are baked in at build time), SITE_DESCRIPTION (keep under 160 chars), KEYWORDS, `pageMeta({title, description, path})`
  (canonical + OG + Twitter; it repeats OG_IMAGE because a page-level openGraph REPLACES the root one), JSON-LD builders.
- `components/JsonLd.js`: escapes `<`. Schema per page: home = SportsOrganization + EducationalOrganization (with live branches as
  SportsActivityLocation) + WebSite; programs = ItemList of Course (BDT offers); faq = FAQPage; how-to-join = HowTo; branches = ItemList; all
  sub-pages = BreadcrumbList.
- `app/robots.js` (disallows /dashboard, /api/, /login), `app/sitemap.js` (7 public URLs incl. /admission), `app/opengraph-image.js`
  (1200×630 card via next/og; avoid radial-gradient, which renders badly in Satori).
- noindex: login/layout.js, dashboard/layout.js. admission/layout.js gives the client admission page its metadata.
- Every public page has exactly one `<h1>` (verified).
- When `public/logo.png` arrives: set `LOGO_PATH = "/logo.png"` in seo.js, put the logo into opengraph-image.js, and regenerate the favicons.
- After going live: add the site to Google Search Console, submit /sitemap.xml, and add the Facebook page URL as `sameAs` in organizationLd.

## 5. Design system (2026-11 redesign)
- **Client palette (required, 2026-11-14):** **Midnight Black `#030407`** (ink-950), **Electric Cobalt Blue `#1558C9`** (brand-600),
  **Acid Lime `#D4FF24`** (lime-400). The client's reference was a dark product site with a lime "Buy now" pill and cobalt accents.
  - Lime is a **fill** (CTA buttons, active-nav bar, highlights, "featured" items) **with ink-950 text**, or lime text on DARK backgrounds only.
    Lime text on white is unreadable. Lime avatars use dark initials.
  - Cobalt = links, eyebrows, charts, focus ring, light-mode accents. `gold-*` = functional **warning** only (fees due, Caps Lock, low attendance).
  - Program colours: Beginner = cobalt, Intermediate = lime, Advanced = ink/slate.
- **Logo:** the official round badge ("Bangladesh Online Skating School", two inline skaters) belongs at **`public/logo.png`**.
  `LogoMark` (Brand.js) renders it in a white circle; if the file is missing it falls back to the drawn SVG mark (`DrawnMark`).
  favicon.svg / icon-*.png / favicon.ico are currently generated from the drawn mark in the client colours. Regenerate them from logo.png once it's added.
- The signature visual is the "rink lines" SVG (concentric track lanes plus a gliding light streak). No emoji logos.
- **Tokens** (tailwind.config.js): `brand-50…950` (cobalt), `ink-50…950` (midnight), `lime-50…900`, `gold-200…600`. **`slate-*` is aliased to `ink`**, and `teal`/`navy`/`amber`
  are legacy aliases (→ brand-600 / ink-950 / gold-400), so old class names still render on-palette. Prefer the new names in new code.
- **Type:** Inter for UI (`font-sans`), **Sora** for headings and big numbers (`font-display`). Headings are semibold with tight tracking.
  Use `tabular` for numbers. ৳ falls back to a system glyph (Sora/Inter lack it); that's expected.
- **Surfaces:** pages sit on `bg-ink-50` (dark: `ink-950`); cards = `cx.card` (white, hairline shadow; dark: ink-900/70 + white/7 ring).
  Primary button = ink-950 (dark: white) via `cx.btnPrimary`; the brand-coloured CTA = `cx.btnBrand`; destructive = `cx.btnDanger`.
- **Page skeleton:** every dashboard page starts with `<PageHeader title subtitle actions />`, then cards. Lists use
  `divide-ink-100 dark:divide-white/[0.05]`. Destructive actions always go through `ConfirmDialog` with a specific message.
- **Dark mode:** always pair light classes with `dark:` variants; translucent tints (`bg-red-500/[0.07]`) work in both themes.
- **Motion:** `animate-rise` (hero), `animate-glide` (rink streak), `animate-scaleIn` (dialogs). Respect reduced motion (globals.css does).
- **Widths:** public pages use ONE container, `wrap` from SiteShell.js (`max-w-[1680px]`, side padding px-4 → 2xl:px-10).
  The owner prefers COMPACT layouts: little empty space, tight sections (Section = py-12 sm:py-16), a small CTA band, and a one-line Prev/Next strip. Never
  hard-code `max-w-7xl` on a public section, or the edges stop lining up. Headings scale up at `2xl:`. The dashboard `<main>` is capped at
  1760px. Forms (admission, login) stay narrow on purpose for readability.
- Utilities in globals.css: `.grain` (noise overlay), `.hairline-grid`, `.tabular`, `.text-balance`; global `:focus-visible` ring.
- Screenshots: a headless Chrome DevTools-protocol script was used during the redesign (kept outside the repo). Use real browser checks for UI changes.

## 6. Conventions
- JavaScript only, App Router, `"use client"` pages under dashboard fetch through `src/lib/api.js`.
- New DB changes: edit `schema.prisma`, then `npx prisma migrate dev --name <name>` locally (creates the migration folder; commit it).
  Prod uses `prisma migrate deploy` only. Never `migrate reset` against prod.
- Dark mode: always pair light classes with `dark:` variants (recent commits did a dark-mode pass).
- Commit style: conventional commits (`feat:`, `fix:`, …).

## 7. Known issues / gotchas
- `DEPLOY.md` references `DEPLOY-CLOUDFLARE.md`, which doesn't exist.
- Commits 60da055/3a259c2 say Analytics/SpeedInsights were added, but `src/app/layout.js` doesn't render them.
- `rate-limit.js` is in-memory, so on Vercel serverless each instance has its own counters (weak protection). The same holds for the
  middleware's per-IP `/api/*` limit (`API_LIMITS`: 600 req/min and 120 writes/min in prod, 10× in dev).
- Student `photo` is stored as a base64 data URL in Postgres (fine for small use, bloats the DB at scale).
- Locally there's no proxy IP header, so `clientIp()` returns `local` or `::1`, and all local logins share one per-IP bucket (20 per 15 min).
- Local DB currently holds **sample data** (3 branches, 3 coaches `coach1-3@local.test` / `Coach-pass-1`, 16 students
  `student1-16@local.test` / `Student-pass-1`, payments, notices, schedule). It was seeded through the API from a scratchpad script, not
  committed. Wipe it with `localdb.py reset` + setup + migrate + bootstrap-admin.
- `npm audit`: several dev-tooling advisories (brace-expansion, js-yaml, effect, deepmerge-ts). Mostly transitive via eslint/prisma.

## 7b. Git workflow & restore points
- Remotes:
  - `origin` = `github.com/nagaxor/skating-school` (**owner's own repo, kept PRIVATE**). Push here.
  - `upstream` = `github.com/ShahriyarH10/skating-school` (original, read-only for us; `git fetch upstream` to get its updates).
- The original repo's Vercel project auto-deploys *its* `main` to production. Do the work on a branch and merge only when it's verified.
- Working branch: `local-dev-setup`.
- Before each bigger change, create an annotated tag `checkpoint-YYYY-MM-DD-<topic>` so the owner can roll back:
  - see the code at that point: `git checkout <tag>`
  - undo everything after it on the current branch: `git reset --hard <tag>` (destructive, so confirm first)
- Tags so far: `checkpoint-2026-11-14-local-setup` (local env + this file), `checkpoint-2026-11-14-before-redesign` (before redesign branch).
- Branch `redesign`: phase 1 security, phase 2 design + features. Not merged to `main` yet.
- `nagaxor` has no write access to `upstream` (403 on 2026-11-14), which is why the owner's own repo is `origin`.
- Push: `git push -u origin main local-dev-setup --follow-tags`.

## 8. Upgrade backlog (prioritized — pick from the top; move to Changelog when done)
0. **Merge `redesign` → `main`** after the owner reviews it locally (`main` deploys to Vercel); run `prisma migrate deploy` on prod first.
0. Guardian notifications (SMS/WhatsApp when a child is marked absent or a fee is due).
0. Nonce-based CSP (drop script `'unsafe-inline'`); persistent (DB) per-IP rate limiting.
1. **Safe patch/minor bumps:** react/react-dom 19.3, zod 4.6, jose 6.2, postcss, autoprefixer, bcryptjs, speed-insights; then `npm audit fix` (non-force).
2. **Wire up or remove** Vercel Analytics/SpeedInsights in `layout.js` (check the CSP allows it).
3. **Add a test setup** (e.g. Vitest for lib/validation + API route tests against the local DB) and add it to `npm run check`.
4. **Next.js 15 → 16** (middleware → `proxy.js` rename, eslint-config-next 16, ESLint 10). Run the official codemod.
5. **Prisma 6 → 7** (new `prisma.config.ts`, driver adapters, generator changes). Do this as its own step.
6. **Tailwind 3 → 4** (CSS-first config); large visual diff, so do it last.
7. Persistent rate limiting (DB table or Upstash) instead of in-memory.
8. Move student photos to object storage (Vercel Blob/S3) instead of DB data URLs.
9. Consider a TypeScript migration (incremental, `allowJs`).

---
