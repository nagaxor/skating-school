# CLAUDE.md (compact core; details live in docs/)

**Rules:** keep this file SHORT; it's loaded every turn. Details: `docs/REFERENCE.md` (open only the section you need) ·
history: `docs/CHANGELOG.md`. After a change: add a 1–3 line entry at the top of docs/CHANGELOG.md; edit REFERENCE.md only if a fact
there changed; edit this file only for a new core rule. Never put secrets here.

## Project
Skating-school management app (Bangladesh): students, instructors, branches (Uttara, Bashundhara, Aftab Nagar, Gulshan), attendance (manual + QR),
fees/receipts (cash, bKash, Nagad, Rocket, bank), schedule, notices, admissions, guardian portal, PWA. Prod: Vercel + Neon Postgres.
Stack: Next.js 15 App Router (**JavaScript, no TS**), React 19, Tailwind 3 (`darkMode: class`), Prisma 6, Zod 4, jose JWT cookie `oss-token`, bcryptjs. Alias `@/*` → `src/*`.

## Local
`npm run local:dev` (Postgres 16 from Python `.venv` pgserver on 127.0.0.1:5433 + next dev :3000) · `npm run local:db:stop` · health `/api/health`.
Admin `admin@local.test`; sample `coach1-3@local.test`/`Coach-pass-1`, `guardian1-3@local.test`/`Guardian-pass-1`.
Migrations: `prisma migrate dev` fails here → `prisma migrate diff --from-migrations prisma/migrations --to-schema-datamodel prisma/schema.prisma
--shadow-database-url postgresql://skating:skating_local@127.0.0.1:5433/skating_shadow --script` into a new folder, then `prisma migrate deploy`.
Verify: `npm run lint` (0 errors, 1 known warning) · `ADMIN_EMAIL=… ADMIN_PASSWORD=… npm run test:security` (144 checks; local login limit is 20/15 min per IP).
Ask the owner before adding npm packages.

## Security & RBAC (must follow)
- `src/lib/rbac.js` is the ONLY place that defines who may do what. APIs: `requirePermission(ctx, "x.y")`. Never write ad-hoc `role === …` gates.
- Scope: `studentScope(ctx)` / `visibleClubIds(ctx)` (lib/access.js). Out-of-scope → **404**. Deny by default.
- New feature: add permission → grant in ROLE_PERMISSIONS → requirePermission in the route → ROUTE_PERMISSIONS if it's a page → add to ENDPOINTS in scripts/security-smoke.mjs.
- Route pattern: `assertSameOrigin` on mutations → `getAuthContext` + `requirePermission` → Zod `safeParse` from lib/validation.js → scope → `json()` → `audit()` for money/people/roles/settings.
- Roles: admin (all), instructor (own branch), student (self), guardian (read-only, linked children; may *request* a new child, admin approves). Sessions revoked via `sessionVersion`.
- QR cards encode `<NEXT_PUBLIC_APP_URL>/scan/<secret token>` (never the id); attendance date is always server "today" in Asia/Dhaka.
- People/admission input: use the rules in `lib/input-rules.js` (shared by the client and Zod) and `readJsonBody` for big bodies. Photos: only through `photoDataUrlSchema` (JPEG, sanitized by lib/image-sanitize.js).
- CSP lives in next.config.js; a new external script/CDN needs a CSP update.

## UI
Palette: Midnight `#030407` (ink-950), Cobalt `#1558C9` (brand-600), Lime `#D4FF24` (lime-400; a fill with dark text, never lime text on white).
Always pair light classes with `dark:`. Dashboard pages: `PageHeader` + `cx.card`; destructive actions → `ConfirmDialog`. Public pages: dark look, `wrap` container,
COMPACT spacing (the owner dislikes empty space). Logo `public/logo.png` is still missing (fallback SVG).

## Git
`origin` = nagaxor/skating-school (private, push here) · `upstream` = original (read-only). Work on branch `redesign`; **never push/merge `main`
without the owner's OK** (main auto-deploys to Vercel; run `prisma migrate deploy` on prod first). Conventional commits. Tag `checkpoint-YYYY-MM-DD-<topic>` before big changes.
