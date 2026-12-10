# MOS — Marketing Operating System  (v3)

React + Node.js/Express + MongoDB · Roles · Leads · Campaigns · Channel reports · Tasks with verification & scoring · Creative workflow · Team leaderboard

---------------------------------------------------------------------
## 1. Run it on your computer (5 minutes)

Needs: **Node.js 18+** and **MongoDB** (local) *or* a free MongoDB Atlas cluster.

**Backend** (terminal 1)
```
cd backend
copy .env.local.example .env        (Mac/Linux: cp .env.local.example .env)
npm install
npm run seed                        <- creates all users + demo data
npm run dev                         <- http://localhost:5000
```
**Frontend** (terminal 2)
```
cd frontend
npm install
npm run dev                         <- http://localhost:5173
```
> `.env.example` / `.env.local.example` start with a dot. On Windows they are visible in Explorer and in `dir /a`.
> If you use MongoDB Atlas: set `MONGODB_MODE=atlas` and `MONGODB_ATLAS_URI=...` in `.env`.

**Check the code is healthy (no database needed):** `cd backend && npm test`  → 129 checks.

---------------------------------------------------------------------
## 2. Demo logins (created by `npm run seed`)

| Role | Email | Password |
|---|---|---|
| Super Admin | admin@mos.com | Admin@123 |
| Manager (Admin) | manager@mos.com | Manager@123 |
| Boss / Management | boss@mos.com | Boss@123 |
| Executive | priya@mos.com | Exec@123 |
| Executive | rohit@mos.com | Exec@123 |
| Designer | designer@mos.com | Design@123 |

**These are public demo passwords — change or delete them before going live.**
The "Demo credentials" box on the login page only appears in `npm run dev`, never in a production build.

---------------------------------------------------------------------
## 3. What each sidebar module does

| Module | What it does |
|---|---|
| **Tasks** | Manager creates & assigns a task with a max score. **Only the assigned person sees/acts on it.** Flow: Pending → Start → Submit (completion note required) → **Manager verifies with a message** (approve + score, or reject + reason) → Verified. Rejected tasks are resubmitted. Nobody can verify their own task. |
| **Leaderboard** | Ranks people by points from *verified* tasks (ties → on-time %). Shown in Tasks and in Marketing Team. |
| **Creative Requests** | Brief (platform, size, copy, deadline) → Manager assigns a designer → Designer starts → submits draft → Manager approves or requests changes (revision counter + full history). Designers see only their own requests. |
| **Marketing Team** | Members, targets, skills, and **live** performance (leads, conversions, task score) calculated from real data. |
| **Roles & Permissions** | 29 permissions × 5 roles. Super Admin edits them; they are enforced by the server for **Tasks and Creatives**. Other modules still use fixed role checks. |
| **Google Business** | Profiles + monthly metrics, **entered manually**. (No Google API sync in this version.) |
| **My Account** (click your name, top right) | Change password · turn **Two-Step Verification** ON/OFF. |

Still "Coming soon": **Customer Management**, **File Management**.

---------------------------------------------------------------------
## 4. Security built in
* Passwords hashed (bcrypt), JWT sessions, account lock after 5 wrong passwords, login rate-limit.
* Two-step verification by e-mail OTP (6 digits, 10 min, max 5 tries). **In production the OTP is sent only by e-mail** — it is never returned by the API.
* Server-side permission checks; task/creative endpoints ignore client-sent `status`, `score`, `verifiedBy` (no self-approval, no score tampering).
* `helmet`, CORS locked to `CLIENT_URL`, NoSQL-injection sanitising, request-size limit.

### Before you go live — checklist
1. Set a long random `JWT_SECRET` and `NODE_ENV=production`.
2. Configure **SMTP** (otherwise users with 2-step ON cannot log in, by design).
3. Change/delete the demo users; turn 2-step ON for admins (My Account).
4. Set `CLIENT_URL` to your exact frontend URL; on the frontend host set `VITE_API_URL=https://<your-backend>/api` (see `frontend/.env.example`; `frontend/vercel.json` already handles page refresh).
5. For a live system create ONLY your own admin with `npm run create-admin` (do **not** run `npm run seed` — it loads demo users with public passwords and, on a cloud database, is blocked unless you use `seed:force`).
6. The public lead-capture webhooks (`/api/webhooks/*`, `/api/integrations/capture/*`) accept posts from anyone — they are rate-limited, but add a secret/URL token before exposing them widely.

---------------------------------------------------------------------
## 5. Honest status of the live integrations
* **Website form, live chat, WhatsApp, IndiaMART, Meta lead webhooks:** endpoints exist and store leads.
* **Meta Ads / IndiaMART pull:** implemented against the vendors' public APIs but **not tested with real accounts**.
* **Google Ads / Search Console:** structure only — the OAuth2 step is not implemented.

---------------------------------------------------------------------
## 6. Tests
`npm test` (backend) loads every route, runs the seed script, and exercises the Task / Creative / Permission / Login rules against in-memory fakes.
It does **not** run against a real MongoDB; when you first run `npm run seed` + the app, report anything unexpected.

---------------------------------------------------------------------
## 7. Put it online for free  →  see **DEPLOYMENT.md**
GitHub (private repo) → MongoDB Atlas (free database) → Render (backend + website, `render.yaml` included).
Secrets are typed into the Render / Atlas dashboards — they are never stored in the repository (`.env` is git-ignored).
