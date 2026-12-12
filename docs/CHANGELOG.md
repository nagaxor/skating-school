# Changelog (newest first; one entry per change)

- **2026-12-13** — Guardians can ask to add another child from the portal; an admin approves (one transaction: student + link + status, double
  approval → 409) or rejects with a reason. New `ChildRequest` model + migration `20261213120000_child_requests`, perm `portal.add_child`,
  `/api/child-requests` (+`/review`), Guardians page review panel + per-guardian "New admission". Security smoke: +5 matrix endpoints, 104 → 144 checks (all pass).

- **2026-12-13** — Phone launcher tiles (dashboard home) show the tap at once: pressed look + dimmed tile with a spinner (`useLinkStatus`)
  until the next page is ready, instead of looking dead for seconds.

- **2026-12-13** — Phone footer compacted (486 → 360px: Explore in 3 columns, empty Contact cell hidden, tighter gaps, bottom padding
  = MobileCta bar + safe area). Home's last step now shows the finish screen and the whole footer, "Developed by" included, on ~650px-tall phones.

- **2026-12-13** — Intro now plays on every full load of `/` (visit or refresh); the `oss-intro-seen` flag and `?intro` replay are gone.
  Still skipped for reduced motion, and not replayed on client-side navigation back to `/`.

- **2026-12-12** — Intro countdown font → Saira 900 italic (`--font-intro`, loaded by IntroCountdown.js only). Sora/Inter have no
  italic, so the slant was browser-faked. Title, Skip and hint keep Sora/Inter.

- **2026-12-12** — Intro rebuilt cinematic + faster: letterboxed title card over a lit rink (streaks, reflection, flares), ~2.7 s countdown,
  then the frame splits open. One CSS timeline (`app/intro.css`) run from the first paint by an inline engine in app/page.js (`landing/intro-engine.js`),
  not React; tap/Space = next beat, Esc/Skip = end, `/?intro` replays. Hero pauses behind it (no remount); RinkStage starts on `oss:intro-end`.

- **2026-12-12** — Hero skater's helmet strap redrawn like real webbing (Skater.js `STRAP_RUNS`): flat bands with lit/dark
  edges and a soft shadow, a V around the ear into a plastic slider below the lobe, a chin strap along the jaw and a buckle
  peeking under the chin. CSS `.sp-strap-*`/`.sp-slider*` replace `.sp-hstrap`/`.sp-hslider`.

- **2026-12-12** — First-visit intro on the home page (`IntroCountdown.js`): "Ready?" → 3 → 2 → 1 → GO! (~4 s, Skip button), then the
  hero remounts so its entrance plays. layout.js's head script adds `html.intro-on` before paint only on `/`, when `oss-intro-seen`
  isn't in localStorage and motion isn't reduced; styles in globals.css (`.intro-*`).

- **2026-12-12** — Fix: on phones the hero skater's face and helmet were see-through (dark). SkaterScene's gradient/clip ids
  were shared by every skater on the page and resolved to the navbar rider's, which is `display:none` below 640px. Ids are now
  per drawing (`useId`, like Brand.js) and the fills are set in JSX (`fill={url("skin")}`), no `url(#…)` left in landing.css.

- **2026-12-12** — API audit (SQLi/auth/IDOR/rate limit): IDOR → scoped 404s in payments POST, students PATCH, users/status,
  schedules POST/DELETE, notices DELETE (new `notices.delete_any`); broken JSON → 400; `intParam` clamps; settings key allow-list;
  middleware per-IP API limit (prod 600 req/min, 120 writes/min). 64 IDOR/auth tests pass; only Prisma queries (no raw SQL).

- **2026-12-12** — Hero skater rides in a loop below lg (`RIDE_QUERY` in RinkStage.js): after the intro it rolls out right,
  then every ~10 s pass re-enters from the left and glides across (0.9 s off-screen gap); ribbons/sparks/rings follow it,
  auto-flips only where the whole flip fits on screen. Desktop unchanged.

- **2026-12-12** — Security audit of admission fields (RCE/SQLi/XSS/SSRF/CSRF): `assertSameOrigin` now refuses a missing
  Origin when `Sec-Fetch-Site` is cross-site/same-site; addresses refuse URLs/schemes (`URL_LIKE_RE`). 105 injection payloads
  x 7 text fields refused; no raw SQL/eval/child_process/server fetch in src.

- **2026-12-12** — Public admission: photo upload removed (schema `.strict()` now refuses `photo`; body cap 32 KB); branch required
  server-side; rate limit split (60 req/h + 5 valid submissions/h per IP, so typo fixes don't lock parents out). Fixes: Zod 4 ignored
  `errorMap` (agree message), client email rule accepted `a..b@` the server refused, passwords capped at 72 bytes (bcrypt), clubs
  fetch crash on error, Enter on an early step jumped to later-step errors, double submit; religion adds Buddhist/Others; fields
  tidied on blur + cleaned in payload; labels linked to inputs with aria-invalid. Copy updated (no photo needed).

- **2026-12-12** — Hero skater nose softened (was too pointed): shorter (tip ~0.3 units less forward), round tip, slightly
  upturned with a wider nose–lip angle (~114°); nose wing, nostril and highlights moved to match.

- **2026-12-12** — Hero skater face painted realistically: gradient skin (`#sk-skin`), soft radial highlights/shadows
  (`#sk-glow`/`#sk-dim`/`#sk-blush`), jaw shadow (`#sk-jaw`), profile eye with lashes, nose wing, two-tone lips, detailed ear,
  nape/temple hair, helmet-rim shadow. Strap is now a V round the ear + slider + chin strap (clipped by `#sk-head-clip`).
  HEAD is an open path (`HEAD_FILL` closes it) and the neck has no top edge, so no line crosses the neck.

- **2026-12-12** — Hero skater: white sticker border round the whole figure (`.hero-rig .skater-fig`, four 0-blur CSS
  drop-shadows of 0.45 viewBox units ≈ 2 px) so the dark outlines no longer vanish on the near-black hero.

- **2026-12-12** — Hero skater head cleanup: helmet Y-strap + buckle replaced by one thin strap along the jaw; face fine lines
  (smile line, lid creases, jaw line) removed; bigger open eye with catchlight, brow lifted off the lid, lighter lips.

- **2026-12-12** — Hero skater face reshaped younger/softer: rounder forehead, small upturned nose, shorter mouth-to-chin,
  round chin, larger eye, cheek blush (`.sp-blush`), lighter jaw shade (`.sp-soft`).

- **2026-12-12** — Login showcase: motto "Every stride, a little braver." centred in the rink (badge + short line, dark halo
  behind), ringed by a larger breathing centre circle (r 23) + dotted outer ring; halfway line/dot removed; chips centred.

- **2026-12-12** — Hero skater head (Skater.js): white helmet shell (gradient `#sk-helmet`, cobalt stripe, vents, Y-strap +
  lime buckle) so it reads on the dark hero; realistic profile face (eye white/iris, nose, lips, chin, jaw shading, thinner warm
  outline). New `.sp-face-*`, `.sp-helmet-*` classes in landing.css (`.sp-face-line`, not `.sp-crease` — that's the pants').

- **2026-12-12** — Login showcase polish: 7 trails (2 per lane on 3 lanes) with comet heads (colour flare + white core), rink
  centre line + breathing centre circle, drifting cobalt/lime glow blobs (`.rt-blob`), "Member portal · 4 branches" live badge,
  icons on the feature chips.

- **2026-12-12** — Login showcase: skater removed; new `components/RinkTrails.js` — 4 faint rink lanes with lime/cobalt light
  trails (bright head + fading tail, glow copy) gliding round at different speeds (`.rt-*` in globals.css). `LoginSkater.js`,
  `SkaterFront.js` and the `.ls-*` CSS are now unused; the navbar still writes the `oss-rider` handoff (harmless, expires in 6 s).

- **2026-12-12** — Login spin redone cartoon style (the layered "3D" spin looked wrong edge-on): one figure, `lsSpinFig` scaleX
  (min width 0.24) + motion blur/shade at edge-on, and lime/blue swoosh rings (`.ls-swirl`) whipping round chest, knees and skates.

- **2026-12-12** — Login spin now has depth: the rig is rendered as 3 layers (far limbs / body / near limbs, `LAYERS` in
  LoginSkater) projected in 2D (`lsSpinNear/Body/Far`: scaleX = cos, translateX = depth·sin, z-index swaps behind), so edge-on it
  reads as a front view with both legs apart. Replaces the flat `rotateY` (a `preserve-3d` stack dropped layers in Chrome).

- **2026-12-12** — Login showcase more 3D: spin is a real `rotateY` 360° under perspective (leans in, hops, far side shaded),
  cruise carves (±14° rotateY), and a perspective rink floor grid (`.ls-floor`) scrolls under the skater.

- **2026-12-12** — Login skater spins a full turn (`.ls-spin`, scaleX = cos of the angle + a small hop; arms-in `spin` pose) and
  lands straight in the power slide.

- **2026-12-12** — Skater wears a helmet everywhere (`SkaterScene`: cobalt shell, lime stripe, vents, visor, chin strap; hair now
  only a nape tuft). Login skater brakes with a power slide (`data-pose="slide"` + `.ls-skid` spray) before cruising; `.ls-box`
  now min(36svh, 22vw) at top 63% so it clears the headline.
- **2026-12-12** — Login skater no longer sits down: after skating in it glides, turns to face the form and keeps cruising on the
  spot (stride loop + `.ls-cruise` sway). `SkaterFront.js` is now unused (kept for now); its sit/plop/dust CSS is unused too.
- **2026-12-12** — Login left panel redesigned: inset rounded cobalt card (faint rink lines, floor glow), short headline + branch line,
  feature chips and © at the bottom; skater shrunk (`.ls-box` height min(42svh, 24vw), top 52%).

- **2026-12-06** — Login skater now ends facing the visitor: after the squat it turns edge-on and a new front view (`SkaterFront.js`)
  drops onto the floor, legs stretched out in a V, hands propped (dust; idle breathing, head tilt, blink, skate wiggle). Its skates
  are the side skate's own shapes (`SKATE`/`FRAME`, now exported by `Skater.js`) mapped to a 3/4 view. `.ls-box` re-centred on it.
- **2026-12-06** — Login showcase text removed; clicking Sign in hands the navbar rider over (`oss-rider` in sessionStorage) to
  `LoginSkater`, which skates in from that spot (perspective growth), glides, squats and plops down to sit (dust; idle breathing/look/blink).
  Direct visit: rolls in from the left; reduced motion: already seated. "Welcome back" is now the h1; ProgramJourney rAF stops once unmounted.
- **2026-12-06** — Hero skater: slim child's arms (no muscle lines, smaller relaxed hand, narrower sleeve, lighter arm outline);
  truss frame replaced by a real-looking one (`FRAME`: silver plate with a boss and axle bolt on each wheel, arches between);
  wheels r 2.3 → 2.15, floor line unchanged. Before this: ankle rivet removed, knee guards added (pad + white cap + straps).
- **2026-12-06** — Hero skater redrawn as an inline skater in a comic style (owner's reference): thick dark outlines, t-shirt with
  white trims, bare arms, leggings, spiky hair (no helmet/pads); inline skates with a hinged cuff on an ankle rivet (shin space),
  liner, strap + buckle, shell, truss frame and 4 wheels. Same rig, classes and poses; scarf removed. Legs/torso/head draw
  fill → shading → outline so joints show no inner lines; the shirt hem is repeated over the near thigh.
- **2026-12-06** — Hero skater: red brake removed (plate back to its original length).
- **2026-12-06** — Hero skater: red stopper moved from the toe to the heel (`.sp-brake`, behind the back wheel; plate extended).
- **2026-12-06** — Hero skater boot made front-heavy so toe and heel read differently: long sloping toe past the front wheel with a
  dark rubber bumper and instep laces, slim upright heel cap, longer sole/plate, toe stop moved ahead of the front wheel.
- **2026-12-06** — Hero skater boot is one piece again (foot + upper pre-rotated 48°, the average ankle bend, drawn twice so no
  seam shows); a flared pant hem in shin space covers the collar, so the leg reads as pants over a boot, not a stump on a slab.
- **2026-12-06** — Hero skater boot redesigned: tapered ankle part (shin space) with padded collar, tongue, laces and a swoosh;
  foot part with toe box + rubber cap, cobalt heel counter, thick sole, metal plate with trucks, toe stop; wheels with dark hubs.
- **2026-12-06** — Hero skater boot split in two: the ankle cuff is drawn in shin space (follows the leg, same width), the foot
  part (~12 units, low shoe + plate + wheels r 2.9) in skate space, so the leg no longer looks like it pops out of the boot.
- **2026-12-06** — Hero skater: boot resized to the foot (~13 units heel-to-toe, was ~20; hugs the ankle, adds tongue and heel
  counter), smaller wheels (r 2.9) with the bottom still on the rig floor line.
- **2026-12-06** — Hero skater redrawn more realistically on the same rig (joints, classes and poses unchanged): tapered limbs with
  muscle shapes and shading, jacket, face profile with brown skin, vented helmet, gloves/pads/wrist guards, high-top quad skates with
  laces, plate and toe stop, fabric scarf. Paint lives in `.sp-*` classes (never animated).
- **2026-12-06** — Hero ribbons follow the skater during the intro (read the live CSS transform), so they no longer appear ahead of it
  at its final spot right after a reload.
- **2026-12-06** — Hero flip: fixed the fake second backflip after the intro landing (keyframes went -360° → +3°, now stay near -360°);
  intro arc ~30% higher (peak ~25svh), tap/auto jump higher (0.34·h, 1.15 s).
- **2026-12-06** — Intro flip: bigger arc (longer flight, same ~19svh height on phone and PC via `max(%, svh)`; `--fx` scales the
  path on phones), natural tuck (knees bent, not folded), stride resumes right after the landing squash (no ~0.5 s frozen pose).

- **2026-12-06** — Skater flips: the stride stops in the air. RinkStage sets `data-pose` (crouch / air tuck / land) on `.hero-figure`, driven by
  the intro CSS animation's own clock (no drift after hydration) and by tap/auto backflips; poses in landing.css. No wheel sparks during the intro.

- **2026-12-06** — Hero intro flip made natural: lean while rolling in, crouch wind-up, push-off stretch, gravity-parabola arc,
  spin about the hips (faster when tucked, lands spotted), slow motion at the top, knee-absorb landing; 3.6 s, title at 2.75 s.

- **2026-12-06** — Home hero intro: the skater rolls in from the left, does a full 360° flip in the air with slow motion at the top
  (`@keyframes skaterIn`, 3.4 s), then rolls to its spot on the right; title/text wait for it (`--intro-d: 2.5s`), backflip hint and first
  auto-jump come after the intro. Reduced motion skips it.

- **2026-12-06** — Home (all sizes): no Previous/Next pager strip, so the finish screen and the footer are one step on PC too; finish padding
  `sm:py-14`. Fixed double space in "Chat on WhatsApp". Login page is always dark (lime Sign in), lock-attempts note removed.

- **2026-12-06** — Phones: home "Ready to start" + footer are one screen. Footer compact below `sm` (logo+slogan one line, small branch chips,
  3-column links, phone+email row; Get started / WhatsApp line / tagline / Contact heading hidden there); home pager hidden on phones;
  FinishLine sizes itself so finish+footer fill a screen (no sliver of the section above). Step scroll merges steps < 48px apart.

- **2026-12-06** — Home Parent portal fills the whole screen on phones/tablets too (header to Apply bar, content centred), so the
  "Ready to start skating?" section no longer peeks in below it.

- **2026-12-06** — Home Parent portal on phones fits one screen (with the stats): tighter spacing, links on one row, stats in a single
  compact row of 4, PortalPreview tighter below `sm` (its small header row hidden there). Very short phones (e.g. 375×667) still take 2 steps.

- **2026-12-06** — Home on phones/tablets now gets the same interactive view as desktop: the programs ride (one card per screen, above the
  fixed Apply bar) and step scrolling by swipe (up/down; sideways inside the ride). Active on any screen ≥500px tall with motion allowed;
  header tagged `data-site-nav`, phone Apply bar `data-bottom-bar`; tall sections step a screen at a time without skipping content.

- **2026-12-06** — Home: removed the separate skill-bands + stats screen (`SpeedBands` deleted); the odometer stats summary now sits as a row
  under the Parent portal section. Steps: hero → programs intro → each card → parent portal (+ stats) → finish → footer.

- **2026-12-06** — Home step scrolling (`site/landing/useStepScroll.js`, desktop ≥1024px with motion only): one wheel flick / arrow / PageDown / Space = one step:
  hero → bands+stats → programs intro → each card → parent portal → finish → footer; sections land under the header. Mark sections with `data-step`.
  On lg the stats and parent-portal sections are at least one screen tall (stats figures enlarged) so no neighbouring section peeks in.

- **2026-12-06** — Home programs ride: frame-rate independent easing, 400vh scroll room, snaps to the nearest card when scrolling pauses
  (not at the section edges), active program label highlighted lime, labels clickable to jump to a card.
  Also settles when entering/leaving: never stops with the rink half on screen (back to the last card or forward to the next section, below the header).

- **2026-12-06** — Public home rebuilt in a kinetic landing style (rink canvas + animated skater, kinetic title, speed bands, odometer stats,
  scroll-ridden programs with fees, finish-line CTA) in Midnight/Cobalt/Lime; nav always dark with ScrollRider, footer restyled.
  New `src/components/site/landing/*` + `src/app/landing.css`; `<main>` uses overflow-x-clip (sticky pin).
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
