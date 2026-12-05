# Changelog (newest first; one entry per change)

- **2026-12-06** — README rewritten as a visual guide: 11 real screenshots in `docs/screenshots/` (desktop + phone, dark, sample local data),
  features, role table, how-to per role, phone install, local setup (uv/pgserver), deploy, security summary.

- **2026-12-06** — Public footer: "Secure portal · encrypted sign-in" → "Developed by nagaxor" linking to https://github.com/nagaxor (new tab).

- **2026-12-05** — Fixed hydration error on every page (browsers hide the theme script's `nonce` → `suppressHydrationWarning` on that tag).
  Fees page: top-right lime "Taka" box + cobalt "Payments" count box, follow search/month filters; month filter defaults to the current month (Dhaka).

- **2026-12-05** — **Phone/tablet launcher for staff.** Below `lg`, users with `attendance.mark` land on equal-size coloured tiles (Attendance, Payment, Dashboard,
  then the RBAC-filtered sidebar MENU); "Dashboard" → `/dashboard?view=overview` (charts, "All options" back link). Desktop unchanged.
  Shell breakpoint md → lg: tablets get the phone header + bottom tabs; sidebar only on ≥1024px.

- **2026-12-05** — **Check-in time.** `Attendance.scannedAt` now = time marked present (QR or by hand; first time kept on re-save; past-day corrections get none).
  Shown as Dhaka 12h time (`lib/time.js`) on the guardian home/child pill, Recent classes list + grid tooltip, and the staff attendance cards. No migration.

- **2026-12-05** — **iPhone/Android web view.** Viewport `viewport-fit=cover` (safe-area insets now real), header/tab bar/toast/content padded for notch + home bar,
  inputs 16px on phones (no iOS zoom), `min-h-screen`/sheets/modals use `dvh`, 44px tap targets, no tap flash / pull bounce, manifest id/scope/shortcuts. Dev "N" indicator turned off (it covered the phone header/tab bar).

- **2026-12-05** — **Photo upload hardening.** New `lib/image-sanitize.js` (pure JS): the server accepts JPEG only, parses it fully and REBUILDS it (drops EXIF/GPS,
  XMP, ICC, comments and anything after EOI = polyglots), needs SOI/frame/scan/EOI, ≤6000 px a side, ≤40 MP, ≤300 KB. The stored photo is the cleaned one.
  Browser: checks the real file signature (not just the extension), refuses images over 50 MP before drawing to a canvas, re-encodes to JPEG. Smoke 104/104 (+8 photo attacks).
- **2026-12-05** — **Admission input hardening** (staff /dashboard/admissions/new + public /admission). New shared `lib/input-rules.js` (allow-list rules used by the form AND Zod):
  Unicode names (Bangla OK), BD mobile `01[3-9]xxxxxxxx` (+88, Bangla digits normalised), NID 10/13/17, birth reg 17, addresses/schools without < > " ` { } =,
  invisible chars stripped, bidi overrides rejected, real dates + age 2–70, blood group enum, `.strict()` (no extra fields). Photo: magic bytes must match type, ≤300 KB.
  Routes: `readJsonBody` (600 KB cap, JSON only → 413/415), staff limit 60/h, active branch only, active guardian only, duplicate birth reg → 409; errors now `fields`.
  Form shows server field errors inline, caps lengths, accepts only JPG/PNG/WebP ≤15 MB. Smoke 96/96 (+28 attack cases).
- **2026-12-05** — Compressed CLAUDE.md (41 KB → ~4 KB core) to save tokens. Details moved to docs/REFERENCE.md, history to docs/CHANGELOG.md.
- **2026-12-05** — **QR fix: "no usable data found" on phone cameras.** Cards now encode a link (`/scan/<token>`) instead of the plain text `OSS1:`.
  New pages `/scan/[token]` (redirect) and `/dashboard/scan/[token]` (marks present, shows the result); RBAC route `/dashboard/scan` → attendance.scan;
  middleware adds `?next=` and login honours it (`/dashboard` paths only). Old cards still scan in the app. Security smoke 68/68.
  Files: lib/{qr,rbac}.js, middleware.js, app/login/page.js, app/scan/[token]/page.js, app/dashboard/scan/[token]/page.js,
  components/{QrCard,QrScanner}.js, scripts/security-smoke.mjs.
<!-- Newest first. Format: YYYY-MM-DD — what changed — files touched -->
- **2026-11-15** — **Admissions + QR attendance.** Staff admission page with a guardian-account step; the public admission creates a guardian login;
  student QR cards (secret token, re-issue, print sheet, guardian view); scan attendance with a camera or USB scanner; server-side Dhaka "today";
  instructors locked to today. Migration `20261114180000_attendance_qr`. RBAC +4 permissions (attendance.scan, attendance.backdate,
  students.qr_rotate, admissions.create) + route /dashboard/admissions. Files: lib/{qr,admission,rbac,validation}.js, api/{admission,admissions,
  attendance,attendance/scan,students/qr}, components/{AdmissionForm,QrCard,QrCardModal,QrScanner}.js, dashboard/{attendance,admissions/new,
  students/qr-cards,students/[id],children/[id],students}, DashboardShell.js, next.config.js, globals.css, package.json, scripts/security-smoke.mjs.
- **2026-11-14** — The owner wants a full page, not a popup. Branch cards now navigate to **/dashboard/branches/[id]** (refreshable,
  shareable, Back works). Transition: a dark "portal" grows from the clicked card's rect to full screen (WAAPI clip-path, 650ms), then
  router.push. The new page calls `window.__releaseBranchPortal()` after its first render, so the old list never flashes (8s safety net); the
  route is prefetched on hover. BranchShowcase.js → BranchView.js (page layout, no modal). RBAC: covered by the /dashboard/branches prefix
  (branches.manage). Verified: frame sequence, direct load, guardian → No access, unknown id → "Branch not found".
- **2026-11-14** — The owner wasn't satisfied with the simple slide-over, so it was replaced by **BranchShowcase**: the clicked card morphs into a
  full panel (clip-path from the card's rect, 900ms ease-in-out) with motion graphics (self-drawing rink, lapping skater, letter-by-letter title,
  count-ups, donut, cascading student cards) and reverses back into the card on close. Verified with a frame sequence (80ms → 2.4s + close) on
  desktop and mobile. BranchDrawer.js deleted. Files: components/BranchShowcase.js, globals.css, dashboard/branches/page.js.
- **2026-11-14** — Branches: clicking a branch card (or Enter/Space) opens an animated drawer with that branch's students. It shows totals,
  an animated program split bar, coaches, search, program filter and a staggered list; each row links to the student profile. Member data is
  prefetched when the page loads, so the drawer is instant. Card actions stop propagation. Deactivate/Delete now use ConfirmDialog
  (removed window.confirm; deactivation now asks first). New `itemIn` keyframe. Files: components/BranchDrawer.js,
  dashboard/branches/page.js, tailwind.config.js.
- **2026-11-14** — **RBAC.** New `src/lib/rbac.js` (29 permissions, 4 roles, route→permission map, `can()`, `canAccessPath()`). Every API
  route now uses `requirePermission` (removed isStaff/isAdmin/requireContext). Menu, page guard ("No access" screen + header label) and buttons
  use the same matrix. New admin page **Roles & Access** (/dashboard/roles). The security test gained a full matrix check (136 cells, all pass).
  Files: lib/rbac.js, lib/access.js, all src/app/api/**, DashboardShell.js, dashboard pages, dashboard/roles/page.js, scripts/security-smoke.mjs.
- **2026-11-14** — **SEO.** Root metadata (metadataBase, title template, keywords, OG/Twitter, robots), per-page metadata with canonicals,
  robots.txt, sitemap.xml, a generated OG share image, JSON-LD (organization + branches, courses with BDT prices, FAQPage, HowTo,
  breadcrumbs), noindex on login/dashboard, admission metadata via layout. Fixed sub-pages missing og:image; home description shortened to
  143 chars. Verified: all JSON-LD parses, 1 h1 per page, `npm run build` OK. Logo still pending (owner must save public/logo.png; the
  Downloads/logo.png on this PC is a different logo).
- **2026-11-14** — Footer redesign (owner asked to make the Explore column nicer). Four columns: brand + clickable branch chips · Explore (6 pages
  in a 2-col grid with dot markers) · Get started (lime "Admission form" and subtle "Portal sign in" action buttons) · Contact (icon tiles that
  turn lime on hover). Shorter footer. On phones the last-page pager button says "Apply now" so the Previous label isn't squeezed. File: SiteShell.js.
- **2026-11-14** — Compact pass (owner: too much space). wrap 1560 → 1680px with smaller side padding. Section spacing py-16/24 → py-12/16.
  CTA band roughly half the height (smaller title and buttons). The Prev/Next pager is now ONE slim strip (prev left, next right; on the last page a
  lime "Start the admission form" button). Less footer padding. Files: SiteShell.js.
- **2026-11-14** — Wide-screen fix (owner: too much empty space left/right). Shared `wrap` container (1560px) for nav, heroes, sections,
  pager and footer. This also fixes misaligned edges between the hero and the sections. 2xl type scale on the hero. Dashboard main 1400 → 1760px.
  Files: SiteShell.js, site/HomeContent.js, DashboardShell.js.
- **2026-11-14** — Navigation/UX pass after self-critique. Menu: Home · Programs · Why us · Branches · How to join · FAQ (Home added).
  New `/how-to-join` page (3 steps, "have these details ready" checklist matching the admission form, fee summary). The home page drops
  the duplicate Explore cards and Steps. A Previous/Next pager on every public page (no dead ends). Brighter inactive nav and footer text.
  Hero chip "Est. 2020" → "4 branches in Dhaka" (it duplicated the stats). OPEN QUESTION for the client: the stats say "6+ affiliated clubs"
  while 4 branches are listed. Confirm the wording.
- **2026-11-14** — Public site split into separate pages per the owner: `/` (home), `/programs`, `/why-us`, `/branches` (live DB), `/faq`.
  All are dark, matching the home hero (midnight bg, lime CTAs/accents, cobalt highlights; no white sections). Shared SiteShell (nav with active
  state + mobile menu, footer, mobile CTA, page hero, CTA band). Copy centralised in lib/site-content.js. Branches page has Google Maps links.
  Server page files export metadata (Icon is a client-module object, so pages render client content components).
- **2026-11-14** — **Client palette applied:** Midnight Black / Electric Cobalt / Acid Lime. Token scales rewritten (brand = cobalt, ink = midnight,
  new lime). Hard-coded hex and rgba glows swept. Lime CTAs (landing, admission submit, btnBrand), lime hero headline, lime active-nav bar,
  lime ring gradients. Program tones changed. Favicon/PWA icons redrawn in the new colours (rendered via headless Chrome; ico built by hand).
  manifest theme/background → #030407. LogoMark now prefers `/logo.png` (official badge, owner to add) with SVG fallback. Files: tailwind.config.js,
  globals.css, layout.js, Brand.js, ui.js, DashboardShell.js, most pages, public/{favicon.svg,favicon.ico,icon-*.png,manifest.json}.
- **2026-11-14** — **Guardian portal + IDOR hardening.** Migration `guardian_portal` (Role.guardian, GuardianLink). New central authz in
  lib/access.js (`isStaff`, `isAdmin`, `studentScope`, `visibleClubIds`). Every API route was refactored from deny-lists to allow-lists and
  scoped reads (students, payments, receipts, attendance, schedules, notices, users/status); out-of-scope records → 404.
  New APIs: `/api/guardians` (admin CRUD + link/unlink, audited), `/api/my-children` (guardian). New pages: Guardians (admin),
  guardian home (child cards), children/[id]. UI role checks are allow-lists too. lib/fees.js for balance history.
  Branch rename now carries notices along. The security smoke test gained ~25 guardian isolation checks (all pass). Local data: branches renamed to
  Uttara / Bashundhara / Aftab Nagar / Gulshan, plus 3 sample guardians.
- **2026-11-14** — **UI polish round 3.** `/admission` rebuilt: dark brand rail with a clickable stepper and program summary, progress bar,
  per-step titles, choice chips (program, gender, shift, blood group, occupation type) instead of dropdowns, father/mother cards,
  a review summary on the last step (validation/submit logic unchanged; the form is always light-themed).
  **Reports** rebuilt: 3/6/12-month range, revenue trend with gridlines and tooltips, donuts by payment method and fee type,
  active students by branch/program. **Student detail** rebuilt: dark hero (photo, contact, admin Reset password / Deactivate),
  metrics (attendance ring, total paid, last payment, enrolled), tabs Profile / Payments / Attendance (12-week Sat→Fri grid).
  **Settings**: sectioned cards, live receipt-header preview, saves only changed keys (cleaner audit log), discard button.
  **Branches**: header + stats, rink-motif cards. Files: src/app/admission/page.js, src/app/dashboard/{reports,settings,branches}/page.js,
  src/app/dashboard/students/[id]/page.js.
- **2026-11-14** — **Redesign phase 2: premium design + features** (branch `redesign`). New design system (tokens, Sora, logo, rink motif),
  new landing (hero + product preview, programs, why-us, live branches, steps, FAQ), new login, new shell (sidebar, top bar,
  Ctrl+K palette, mobile tabs), new overview (revenue chart, fee ring, student "next class" view). Feature work:
  students (edit, deactivate/reactivate, filters, CSV export, confirm dialogs), staff (unified list, admin password reset with generator,
  deactivate, role change with confirm), notices (delete; API returns `mine`), schedule (weekly board, delete, branch filter),
  profile & security (strength meter, last sign-in, sign out everywhere), **Activity Log page**, fee tracker + payments CSV export,
  attendance (only active students, "mark rest present", dark-mode fix). Fixed the `<html>` hydration warning (suppressHydrationWarning).
  Verified: lint 0 errors, `npm run build` OK, security smoke 23/23, headless screenshots of all pages (light/dark/mobile).
- **2026-11-14** — **Redesign phase 1: security hardening** (branch `redesign`, restore point `checkpoint-2026-11-14-before-redesign`).
  Migration `security_hardening` (User.sessionVersion/failedLogins/lockedUntil/lastLoginAt + AuditLog). Session revocation via `sv`,
  DB-backed login lockout, timing-safe login, password policy (letter+number) for new passwords, raster-only photo validation,
  audit logging on all sensitive mutations, new endpoints: `DELETE /api/auth/sessions`, `PATCH /api/users/status`,
  `POST /api/users/password`, `GET /api/audit`, `PATCH /api/students`, `DELETE /api/notices`, `DELETE /api/schedules`.
  Instructor DELETE now validates its id. Role changes revoke sessions. Extra security headers. Dashboard layout uses getAuthContext.
  Added `scripts/security-smoke.mjs` (23/23 pass). Files: prisma/schema.prisma, prisma/migrations/*, src/lib/{security,access,auth,validation}.js,
  src/app/api/**, src/app/dashboard/layout.js, src/app/admission/page.js (password hint), next.config.js, package.json.
- **2026-11-14** — Moved hosting to the owner's own GitHub: renamed `origin`→`upstream` (ShahriyarH10) and added `origin` = nagaxor/skating-school. Merged the repo's existing `test.md` commit into `main` (owner chose to keep it), then merged `main` into `local-dev-setup`. Files: `CLAUDE.md`, `test.md` (from remote).
- **2026-11-14** — Committed the local setup on branch `local-dev-setup` and tagged `checkpoint-2026-11-14-local-setup`. Push to GitHub failed (403, no write access for `nagaxor`). Added §6b Git workflow. Files: `CLAUDE.md`.
- **2026-11-14** — Set up the isolated local environment: Python 3.12 `.venv` with `pgserver` (Postgres 16.2), `scripts/localdb.py`
  (setup/start/stop/status/reset/psql on 127.0.0.1:5433), `npm run local:*` scripts, generated local `.env`, added `.env.example`,
  `requirements-dev.txt`, gitignored `.venv/` and `.localdb/`. Applied migrations 0001–0002 locally, created local admin
  `admin@local.test`. Verified: `/api/health` ok, admin login ok, `/` 200, lint 0 errors. Created this CLAUDE.md.
  Files: `CLAUDE.md`, `scripts/localdb.py`, `package.json`, `.gitignore`, `.env.example`, `requirements-dev.txt`.
