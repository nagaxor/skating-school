<div align="center">

<img src="public/icon-192.png" alt="Online Skating School logo" width="88" />

# Online Skating School

**Run every rink, roster and receipt from one place.**

A management app for a roller-skating school in Bangladesh: admissions, students, attendance (QR or by hand),
fees and receipts, schedules, notices and a parent portal. It works on computers and phones and can be installed like an app.

![Next.js](https://img.shields.io/badge/Next.js-15-000000?logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-19-149eca?logo=react&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-6-2D3748?logo=prisma&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Neon-4169E1?logo=postgresql&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-3-38BDF8?logo=tailwindcss&logoColor=white)
![PWA](https://img.shields.io/badge/PWA-installable-D4FF24)

<img src="docs/screenshots/home.png" alt="Public website home page" width="100%" />

</div>

---

## Contents

- [What it does](#what-it-does)
- [Screenshots](#screenshots)
- [Who can do what](#who-can-do-what)
- [How to use it](#how-to-use-it)
- [Install on a phone](#install-on-a-phone)
- [Run it on your computer](#run-it-on-your-computer)
- [Deploy](#deploy)
- [Tech and security](#tech-and-security)

---

## What it does

| | Feature | What you get |
|---|---|---|
| 📝 | **Online admission** | A 5-step form for parents, with photo upload, branch and program choice. The office sees each application in the dashboard. |
| 👥 | **Students and guardians** | Profiles, search, program and branch filters, active/inactive status, CSV export and printable QR ID cards. |
| ✅ | **Attendance** | Scan a student's QR card with the phone camera, or mark present/absent by hand. The check-in time is saved. |
| 💳 | **Fees and receipts** | Record cash, bKash, Nagad, Rocket or bank payments. Each one gets a receipt number and a printable receipt. |
| 📊 | **Dashboard** | Revenue for 6 months, who has paid this month, collection rate and urgent notices. |
| 📅 | **Schedule and notices** | Weekly class slots per branch and program; notices for everyone or one branch, with an "urgent" flag. |
| 👨‍👩‍👧 | **Parent portal** | Parents see their children's attendance, next class, check-in time, dues and receipts (read-only). |
| 🏢 | **Branches** | Uttara, Bashundhara, Aftab Nagar and Gulshan. Trainers only see their own branch. |
| 🛡️ | **Activity log** | Who signed in, who took a payment and who changed a setting, with the date and time. |

---

## Screenshots

### Staff dashboard

<img src="docs/screenshots/dashboard.png" alt="Staff dashboard with revenue chart, fee collection ring and monthly tracker" width="100%" />

### Attendance and fees

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/attendance.png" alt="Attendance page with QR scanner" /></td>
    <td width="50%"><img src="docs/screenshots/fees.png" alt="Fees and payments with total amount and count" /></td>
  </tr>
  <tr>
    <td align="center"><b>Attendance</b>: scan QR cards or mark by hand</td>
    <td align="center"><b>Fees</b>: search, month filter, total in taka and number of payments</td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/screenshots/students.png" alt="Students list" /></td>
    <td width="50%"><img src="docs/screenshots/schedule.png" alt="Weekly schedule" /></td>
  </tr>
  <tr>
    <td align="center"><b>Students</b>: search, filters, QR cards, export</td>
    <td align="center"><b>Schedule</b>: weekly classes by day</td>
  </tr>
</table>

### On a phone

<table>
  <tr>
    <td align="center" width="25%"><img src="docs/screenshots/launcher-mobile.png" alt="Phone home with big buttons for staff" /></td>
    <td align="center" width="25%"><img src="docs/screenshots/fees-mobile.png" alt="Fees page on a phone" /></td>
    <td align="center" width="25%"><img src="docs/screenshots/guardian-mobile.png" alt="Parent portal on a phone" /></td>
    <td align="center" width="25%"><img src="docs/screenshots/admission-mobile.png" alt="Online admission form on a phone" /></td>
  </tr>
  <tr>
    <td align="center"><b>Staff home</b><br/>big buttons</td>
    <td align="center"><b>Fees</b><br/>cards, bottom tabs</td>
    <td align="center"><b>Parent portal</b><br/>children and dues</td>
    <td align="center"><b>Admission</b><br/>5-step form</td>
  </tr>
</table>

### Sign in

<img src="docs/screenshots/login.png" alt="Sign-in page" width="100%" />

---

## Who can do what

Every account has one role. The app checks the role on every page and every request.

| Role | Can see | Can do |
|---|---|---|
| **Admin** | Everything, every branch | Everything: staff, branches, roles, settings, past-day attendance corrections, activity log |
| **Trainer (instructor)** | Their own branch only | Admissions, students, attendance (today), payments, schedule, notices |
| **Student** | Their own profile | View their attendance, payments, schedule and notices |
| **Guardian (parent)** | Only children linked to them | Read-only: attendance, check-in time, dues, receipts, classes |

> Parents can't link children themselves. The school office links a child's admission to the parent's account.

---

## How to use it

### For admins and trainers

**Sign in** at `/login`. On a phone or tablet you land on a screen of big buttons; tap one to open that page.
**Dashboard** opens the charts.

<details open>
<summary><b>✅ Take attendance</b></summary>

1. Open **Attendance**. The date is set to today automatically (Bangladesh time).
2. **Scan QR**: tap **Start camera** and point it at a student's QR card. You hear a beep and the student is marked present.
3. **Mark by hand**: tap ✓ (present) or ✕ (absent) for each student, or **Mark rest present**, then **Save attendance**.
4. Each present student shows the time they were marked, e.g. *In at 4:15 PM*. Parents see the same time.

</details>

<details>
<summary><b>💳 Record a payment</b></summary>

1. Open **Fees & Payments** (or the **Payment** button) and tap **Record payment**.
2. Choose the student, amount, method (Cash, bKash, Nagad, Rocket, Bank Transfer), type and month.
3. Save. A receipt number is created; tap **View Receipt** to see and print it.
4. The page opens on the **current month**. The lime box shows the total **Taka** and the blue box the number of **Payments**.
   Use the search box (student name or receipt number) or pick **All months**; both boxes update.
5. **Export** downloads what you see as a CSV file for Excel.

</details>

<details>
<summary><b>📝 Admit a new student</b></summary>

- **Office:** **New Admission** in the menu.
- **Parents online:** share the public link `/admission`. Applications appear in the dashboard.
- Photos must be JPEG/PNG; the app shrinks them and removes hidden data (like GPS location) automatically.

</details>

<details>
<summary><b>🪪 Print QR cards</b></summary>

**Students → QR cards** prints a sheet of cards. Each card holds a secret link, never the student's ID. A phone camera that scans it opens the attendance page.

</details>

<details>
<summary><b>📅 Schedule, 📢 notices and 📈 fee tracker</b></summary>

- **Schedule**: add weekly class slots (day, time, program, trainer) per branch.
- **Notices**: post to everyone or one branch; mark important ones **urgent**.
- **Fee Tracker**: month by month, who has paid and who is due.

</details>

<details>
<summary><b>🛡️ Admin only</b></summary>

- **Staff / Guardians / Branches**: create accounts, link children to parents, activate or deactivate accounts, reset passwords.
- **Roles & Access**: see exactly which role can do what.
- **Activity Log**: sign-ins, payments and changes, grouped by day.
- **Settings**: school-wide settings.

</details>

### For parents

1. Sign in with the account the school gave you. **My Children** opens first.
2. The top card shows the total **outstanding** fees for all your children.
3. Each child card shows: today's status (*In class today · 4:15 PM*, *Absent*, *No class today*), this month's attendance, the next class and the balance.
4. Tap a child for full attendance history, receipts, balance by month and class times.
5. **Active / Deactivated** tabs: children who no longer attend are under *Deactivated*.

---

## Install on a phone

The app can be added to the home screen and then opens full-screen, like an app.

| iPhone (Safari) | Android (Chrome) |
|---|---|
| Open the site → **Share** button → **Add to Home Screen** | Open the site → **⋮** menu → **Install app** (or **Add to Home screen**) |

On Android, long-press the app icon for shortcuts to **Fees**, **Schedule** and **Notices**.

---

## Run it on your computer

### Option A: Windows quick start (local database included)

Needs **Node.js 20+**. PostgreSQL 16 runs from a private Python 3.12 environment inside the project (`.venv/`), so nothing is installed system-wide.

```powershell
# 1) Private Python 3.12 + PostgreSQL binaries (first time only)
python -m pip install --user uv
uv venv .venv --python 3.12
uv pip install --python .venv\Scripts\python.exe -r requirements-dev.txt

# 2) Local database + .env (listens on 127.0.0.1:5433 only)
npm run local:db:setup

# 3) App, tables and your admin account
npm ci
npx prisma migrate deploy
$env:ADMIN_EMAIL="admin@local.test"; $env:ADMIN_NAME="Local Admin"; $env:ADMIN_PASSWORD="<12+ characters>"
npm run db:bootstrap-admin

# 4) Every day after that
npm run local:dev          # starts the database and the app on http://localhost:3000
```

A new database is empty. Sign in as the admin, then add branches, staff, guardians and students in the app.
Stop the database with `npm run local:db:stop`. Health check: <http://localhost:3000/api/health>.

### Option B: your own PostgreSQL / Neon

```bash
cp .env.example .env        # fill in DATABASE_URL, DIRECT_URL, JWT_SECRET, NEXT_PUBLIC_APP_URL
npm ci
npx prisma generate
npx prisma migrate deploy
npm run dev
```

### Create or reset an admin

```powershell
$env:ADMIN_EMAIL="admin@yourdomain.com"; $env:ADMIN_NAME="School Admin"; $env:ADMIN_PASSWORD="A-strong-unique-password"
npm run db:bootstrap-admin
```

### Useful commands

| Command | What it does |
|---|---|
| `npm run dev` | Start the app in development mode |
| `npm run build` / `npm start` | Production build / run it |
| `npm run lint` | Check the code |
| `npm run test:security` | 104 security checks against a running app (needs `ADMIN_EMAIL` and `ADMIN_PASSWORD`) |
| `npm run db:studio` | Browse the database in Prisma Studio |

---

## Deploy

Production runs on **Vercel** with a **Neon** PostgreSQL database.

1. Set the environment variables in Vercel: `DATABASE_URL`, `DIRECT_URL`, `JWT_SECRET` (32+ random characters) and `NEXT_PUBLIC_APP_URL` (your real domain).
2. Run `npx prisma migrate deploy` against the production database **before** deploying new code.
3. Push to `main`; Vercel builds and deploys automatically. Day-to-day work happens on the `redesign` branch.
4. Create the first admin with `npm run db:bootstrap-admin`.

The full step-by-step guide is in **[DEPLOY.md](DEPLOY.md)**.

---

## Tech and security

**Stack:** Next.js 15 (App Router, JavaScript) · React 19 · Tailwind CSS 3 · Prisma 6 · PostgreSQL (Neon) · Zod 4 · jose (JWT) · bcryptjs

```
src/
  app/            pages and API routes (dashboard/, api/, admission/, login/)
  components/     UI: DashboardShell, GuardianHome, AttendanceGrid, QR scanner, ...
  lib/            rbac.js (who may do what), access.js (branch scope), validation.js, auth.js
prisma/           schema.prisma and migrations
docs/             REFERENCE.md, CHANGELOG.md, screenshots/
```

**Security highlights**

- Sign-in sessions are kept in an `httpOnly`, `SameSite=strict` cookie (`__Host-` prefixed in production), and passwords are hashed with bcrypt.
- Accounts lock for 15 minutes after 5 failed sign-ins. Changing a password signs out every device.
- One permission table ([`src/lib/rbac.js`](src/lib/rbac.js)) controls every page and request. Trainers and parents only ever see their own branch or children.
- Strict Content Security Policy with a fresh nonce on every request; every form and request body is checked by allow-list rules.
- Uploaded photos are rebuilt as clean JPEGs, with EXIF/GPS data and hidden content removed.
- QR cards carry a secret token, never a database ID.

More in **[SECURITY.md](SECURITY.md)**, **[docs/REFERENCE.md](docs/REFERENCE.md)** and **[docs/CHANGELOG.md](docs/CHANGELOG.md)**.

---

<div align="center">

Developed by **[nagaxor](https://github.com/nagaxor)**

</div>
