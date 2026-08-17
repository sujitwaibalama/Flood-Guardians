# Flood Guardians — Current System Plan

**Saved at:** `docs/SYSTEM.md`  
**Module:** CT071-3-3-DDAC (Designing & Developing Cloud Applications)  
**Product:** Nepal flood early-warning desk  
**Team:** Sujit Waiba · Sulav Maharjan · Saroj  
**Status:** Implemented locally; ready to deploy to Elastic Beanstalk + RDS

This document describes **how the built system works today**, not the original pre-code plan. The older planning file is `DEVELOPMENT_PLAN.md`. Deploy steps are in `docs/DEPLOYMENT.md`.

---

## 1. What it is

Flood Guardians is an **authority-driven** web app. Only admins can publish flood warnings. The public can read alerts, find evacuation centres, read safety guides, and keep a profile.

It is **not** a weather API, not a citizen reporting tool, and not a rumour feed.

**Audience**

| Who | What they do |
|-----|----------------|
| Public user | Register (Gmail or any email), log in, view active alerts / centres / guides, edit profile |
| Authority admin | Same login desk, then dashboard, publish alerts, manage centres and guides, list users |
| Guest (not logged in) | Read home, alerts, centres, guides. Cannot create alerts |

---

## 2. How the whole system works (one picture)

```
 Browser (HTML + CSS + JS)
        │  same origin
        │  fetch('/api/...') + Authorization: Bearer <JWT>
        ▼
 Express on Node.js
   • serves public/ static pages
   • /api JSON
   • JWT + role checks
        │
        ▼
 MySQL  (local now, Amazon RDS in production)
   users · alerts · evacuation_centres · preparedness_guides
```

**Local run:** `npm run dev:memory` starts a temporary MySQL, applies `sql/schema.sql`, seeds demo data, then serves **http://localhost:3000**.

**Production run:** Elastic Beanstalk runs `node server.js` (`Procfile`). Env vars point at Amazon RDS. On first start the app creates tables if missing and, if the database is empty, seeds the officer account. Health checks: `/health` (app up) and `/api/health` (database up).

---

## 3. Tech stack

| Layer | Choice | Why |
|-------|--------|-----|
| Pages | Multi-page HTML in `public/` | No React build step; EB-friendly |
| CSS | Custom design system + Bootstrap 5.3 | Shared look; grid and forms |
| Client JS | `public/js/api.js`, `navbar.js`, `utils.js`, `google-auth.js` | JWT in `localStorage`, shared nav |
| Server | Node.js 18+ · Express | Native EB Node platform |
| Validation | express-validator | Forms and APIs |
| Security headers | helmet | Basic HTTP hardening |
| Auth rate limit | express-rate-limit on `/api/auth` | Slow brute-force |
| Passwords | bcryptjs (cost 10) | Never store plain text |
| Session | JWT (Bearer), 1 day default | Stateless; works on multiple EB instances |
| Google (optional) | Google Identity Services + `google-auth-library` | Real Gmail one-click sign-in |
| Database | MySQL 8 · mysql2 pool · utf8mb4 | Nepali text; RDS later |
| Logs | morgan | `dev` locally, `combined` in production |
| Hosting target | AWS Elastic Beanstalk | Assignment Task #1 |
| Cloud DB target | Amazon RDS MySQL | Assignment Task #1 |
| Notices | `src/services/notification.service.js` | Amazon SNS email when configured |

---

## 4. Roles and rules

| Rule | Detail |
|------|--------|
| Roles | `public` or `admin` (column on `users`) |
| Who can register | Anyone with a valid email, including real Gmail. New accounts are always `public` |
| Who becomes admin | Seeded `admin@floodguardians.np` (or a row you insert). Public signup cannot pick admin |
| Public alerts | Only `status = 'active'` |
| Public centres | Only `status = 'active'` |
| Public guides | Only `is_published = 1` |
| Admin APIs | JWT required + `role === 'admin'` on the server. Hiding the admin nav is not enough |
| Deactivated user | `is_active = 0` cannot log in |

### Alert lifecycle

```
create  →  draft
              │  admin Publish
              ▼
            active   ←  only this is shown to the public
              │  admin Deactivate
              ▼
           inactive
```

Publish sets `published_at`. Deactivate sets `deactivated_at`. Delete is hard delete (admin only). Prefer deactivate for a live warning.

---

## 5. User flows

### 5.1 Guest

1. Open `/` — hero, live staff gauge (highest active level), latest 3 alerts, how-to steps, Nepal emergency numbers (100 / 102 / 101 / 114).
2. Open **Active Alerts** — filter by Alert / Warning / Danger.
3. Open **Evacuation Centres** — filter by district.
4. Open **Safety Guides** — filter by category (Before / During / After / Kit).
5. Register or Login when they want a saved profile.

### 5.2 Register (public)

1. `/register.html`
2. Enter full name, **real email** (Gmail accepted, dots and `+` tags kept), optional phone, password (min 8).
3. Or **Continue with Google** if `GOOGLE_CLIENT_ID` is set.
4. `POST /api/auth/register` or `POST /api/auth/google`
5. JWT + user stored in `localStorage` (`fg_token`, `fg_user`)
6. Redirect to `/alerts.html`

Duplicate email → `409 Email already registered`.

### 5.3 Login

1. `/login.html` — same desk for public and admin.
2. Email + password, or Google.
3. `POST /api/auth/login`
4. If `role === admin` → `/admin/dashboard.html`
5. If `role === public` → `/alerts.html`
6. Google-only accounts (no password) are told to use Google.

### 5.4 Public user after login

- Navbar shows name chip + Logout (and Admin Panel only if they are admin).
- **Profile** `/profile.html` — change name and phone. Email is read-only.
- Still only **read** alerts / centres / guides. They cannot publish.

### 5.5 Admin

1. Log in as `admin@floodguardians.np` / `Admin@123` (demo).
2. **Dashboard** — totals: all alerts, active alerts, danger-active, public users, active centres, published guides, last 5 alerts.
3. **Alerts** — list all statuses. Create draft, edit, publish, deactivate, delete.
4. **Centres** — add / edit / activate / deactivate / delete.
5. **Guides** — add / edit / delete.
6. **Users** — list registered people (no passwords).
7. **Public site** link to see what citizens see.

Admin HTML pages also check `requireAdmin()` in JS and redirect to login. The API still enforces the role.

### 5.6 Logout

Client deletes `fg_token` and `fg_user` and returns home. JWT is stateless; there is no server logout list.

---

## 6. Pages (what the user sees)

### Public (`public/`)

| URL | Page |
|-----|------|
| `/` | Home + live gauge |
| `/alerts.html` | Active warnings |
| `/centres.html` | Evacuation centres |
| `/guides.html` | Safety guides |
| `/register.html` | Create account / Gmail |
| `/login.html` | Sign in |
| `/profile.html` | Own profile (auth) |
| `/404.html` | Unknown URL |

### Admin (`public/admin/`)

| URL | Page |
|-----|------|
| `/admin/dashboard.html` | KPIs + recent alerts |
| `/admin/alerts.html` | Manage warnings |
| `/admin/alert-form.html` | Create / edit alert |
| `/admin/centres.html` | Manage centres |
| `/admin/centre-form.html` | Create / edit centre |
| `/admin/guides.html` | Manage guides |
| `/admin/guide-form.html` | Create / edit guide |
| `/admin/users.html` | User list |

Shared chrome is injected by `public/js/navbar.js` (nav + footer). Design tokens live in `public/css/style.css`.

---

## 7. API map

Base: `/api`  
Success: `{ "success": true, "data": ... }`  
Error: `{ "success": false, "message": "..." }`  
Auth header: `Authorization: Bearer <token>`

| Method | Path | Who | Purpose |
|--------|------|-----|---------|
| GET | `/health` | Anyone | App liveness (`ok`) |
| GET | `/api/health` | Anyone | DB ping |
| GET | `/api/config` | Anyone | `{ googleClientId }` or null |
| POST | `/api/auth/register` | Anyone | Create public user |
| POST | `/api/auth/login` | Anyone | JWT |
| POST | `/api/auth/google` | Anyone | Google ID token → JWT |
| GET | `/api/auth/me` | Auth | Current user |
| GET / PUT | `/api/users/me` | Auth | Profile |
| GET | `/api/alerts` | Public: active only. Admin: filters | List |
| GET | `/api/alerts/:id` | Public if active | Detail |
| POST | `/api/alerts` | Admin | Create (draft or publish) |
| PUT | `/api/alerts/:id` | Admin | Edit |
| PATCH | `/api/alerts/:id/publish` | Admin | → active |
| PATCH | `/api/alerts/:id/deactivate` | Admin | → inactive |
| DELETE | `/api/alerts/:id` | Admin | Remove |
| GET | `/api/admin/dashboard` | Admin | Counts |
| GET | `/api/admin/users` | Admin | User list |
| GET | `/api/centres` | Public: active | List |
| POST / PUT / PATCH / DELETE | `/api/centres…` | Admin | Manage |
| GET | `/api/guides` | Public: published | List |
| POST / PUT / DELETE | `/api/guides…` | Admin | Manage |

---

## 8. Database

File: `sql/schema.sql`  
Charset: **utf8mb4** (Nepali text).

```
users 1 ────── * alerts   (created_by)
users.role = public | admin

evacuation_centres     (standalone)
preparedness_guides    (standalone)
```

| Table | Important fields |
|-------|------------------|
| `users` | full_name, email (unique), password_hash, phone, role, **auth_provider**, **google_sub**, is_active |
| `alerts` | title, message, level (Alert/Warning/Danger), affected_area, status (draft/active/inactive), created_by, published_at, deactivated_at |
| `evacuation_centres` | name, address, district, capacity, contact_number, status |
| `preparedness_guides` | title, content, category, is_published |

On boot, `src/config/migrate.js` adds `auth_provider` and `google_sub` if an older database is missing them.

**Demo seed** (`npm run seed` / included in `dev:memory`)

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@floodguardians.np | Admin@123 |
| Public | ram@example.com | User@1234 |

Also seeds sample alerts, 5+ centres, and 4 guides.

---

## 9. Auth and Gmail (current behaviour)

1. **Email + password**
   - Any valid email is accepted, including `@gmail.com` and `@googlemail.com`.
   - Address is trimmed and lowercased only. **Dots and `+` tags are kept** (`first.last+flood@gmail.com` stays that way).
   - Password hashed with bcrypt.

2. **Continue with Google** (optional)
   - Set `GOOGLE_CLIENT_ID` in `.env` and on Elastic Beanstalk.
   - Add site origin in Google Cloud (e.g. `http://localhost:3000` and the EB HTTPS URL).
   - Browser sends Google ID token to `POST /api/auth/google`.
   - Server verifies token, requires `email_verified`.
   - Finds or creates a `public` user. Google-only users cannot use a password until they have one.

3. **JWT**
   - Signed with `JWT_SECRET` (required, 32+ chars, in production).
   - Payload: `id`, `email`, `role`, `full_name`.
   - Client sends it on every protected call.

---

## 10. Frontend behaviour

- `API` in `public/js/api.js` prefixes `/api`, attaches JWT, parses JSON errors.
- Navbar reads `data-nav="public|admin"` and `data-page="..."` on `<body>`.
- Admin pages call `requireAdmin()`; profile calls `requireAuth()`.
- Home gauge reads `GET /api/alerts` and fills the staff to Danger / Warning / Alert / Normal.
- Design: monsoon ink, silt gold, Syne display + Manrope body. Favicon is `public/favicon.svg`.

---

## 11. Server start sequence

`server.js`

1. Load `.env`
2. In production, exit if `JWT_SECRET` is weak or DB name/host/user missing
3. Ping MySQL
4. Run column migrations
5. Listen on `HOST` (`0.0.0.0`) and `PORT` (3000 local, EB sets its own)
6. SIGINT / SIGTERM close the HTTP server

`scripts/dev-with-memory-db.js` does the same after starting an in-memory MySQL and seeding.

---

## 12. Deploy shape (Task #1)

```
Internet
   → Elastic Beanstalk (Node, npm start → node server.js)
        → Amazon RDS MySQL :3306 (same VPC, SG from EB only)
```

Pack without `node_modules` or `.env`: `bash scripts/pack-eb.sh`  
Checklist and env table: `docs/DEPLOYMENT.md`

Email notices: if `SNS_TOPIC_ARN` is set, publishing a warning (and Staff → Email) sends through Amazon SNS. People must confirm the Amazon subscription mail. If SNS is not set, the site still runs and email is skipped.

---

## 13. Team ownership (for marks / videos)

| Member | Unique features | Main files |
|--------|-----------------|------------|
| **Sujit Waiba** | Create & publish alerts · Admin dashboard | `alerts.*`, `dashboard.*`, `public/admin/dashboard.html`, `admin/alerts.html`, `admin/users.html` |
| **Sulav Maharjan** | Registration & login · View alerts + profile | `auth.*`, `users` profile, `register.html`, `login.html`, `alerts.html`, `profile.html` |
| **Saroj** | Evacuation centres · Preparedness guides | `centres.*`, `guides.*`, public + admin centre/guide pages |

Shared: schema, `app.js`, `style.css`, navbar, README, this system plan.

Full matrix: `docs/WORKLOAD_MATRIX.md`

---

## 14. What is in / out of scope (this version)

**In**

- Auth (email, Gmail, optional Google)
- Alert draft → publish → deactivate
- Centres and guides CRUD
- Admin dashboard
- Responsive public + admin UI
- EB + RDS deploy files

**Out (on purpose)**

- Live rainfall / DHM weather API
- Citizens creating alerts
- SMS / Lambda / SES (SNS email is enough for this submission)
- Maps / GPS tracking
- Native mobile apps
- Nepali UI language (schema already supports Nepali text)

---

## 15. Related files

| File | What it is |
|------|------------|
| **`docs/SYSTEM.md`** | **This document — current system plan** |
| `README.md` | Short start + stack |
| `DEVELOPMENT_PLAN.md` | Original build plan (before/during coding) |
| `docs/DEPLOYMENT.md` | AWS step-by-step |
| `docs/WORKLOAD_MATRIX.md` | Who owns which feature |
| `sql/schema.sql` | Database |
| `.env.example` | Env template |

---

## 16. Demo script (end to end)

1. Open http://localhost:3000 — gauge should show **Danger** if the Bagmati sample is seeded.
2. Register with a real Gmail → land on Active Alerts.
3. Open Centres, filter a district; open Guides.
4. Log out. Log in as admin.
5. Dashboard numbers match the lists.
6. Create a draft alert → it does **not** appear on the public page.
7. Publish it → it appears. Deactivate → it disappears.
8. `/health` returns `ok`. `/api/health` returns `"db":"up"`.
