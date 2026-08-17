# Flood Guardians – Full System Development Plan

**Module:** CT071-3-3-DDAC (Designing & Developing Cloud Applications)  
**Team:** Sujit Waiba · Sulav Maharjan · Saroj  
**Title:** Flood Guardians – Nepal Flood Early Warning System  
**Status:** Ready for implementation (greenfield)  
**Primary stack:** Node.js + Express · Bootstrap 5 · Amazon RDS (MySQL) · Elastic Beanstalk

---

## Part A — Deep Analysis of the Original Plan

### A.1 What is solid and should be kept

| Area | Assessment |
|------|------------|
| **Scope discipline** | Excellent. No weather APIs, no public report-to-alert flow. This is realistic for a student AWS assignment and avoids scope creep. |
| **Role model** | Clear split: Public vs Authority Admin. Easy to enforce with JWT + `role` column. |
| **Workload split** | Three members × two unique features each maps cleanly to marking rubrics. |
| **AWS Task #1 architecture** | EB → RDS is the standard, mark-friendly path. Simple enough to deploy and demo. |
| **Tech stack** | Node + Express + Bootstrap is fast to learn and EB-native. RDS MySQL satisfies the cloud DB requirement. |

### A.2 Gaps and risks to fix before coding

| Gap / Risk | Why it matters | Decision in this plan |
|------------|----------------|------------------------|
| **No schema details** | Foreign keys, enums, indexes, soft-delete vs hard-delete undefined | Full SQL in Part C |
| **Auth ambiguity** | “JWT or Session” left open | **JWT (Bearer)** for API + simple cookie/localStorage on client; easier on multi-instance EB |
| **Admin login vs public login** | Two login pages risk duplicate logic | **One auth system**, same `/login`; redirect by `role` after login. Optional separate Admin Login URL that reuses the same API. |
| **Alert lifecycle incomplete** | Draft → Publish → Deactivate not fully specified | Explicit status machine: `draft` → `active` → `inactive` |
| **Who can see what** | Public must only see **published/active** alerts | API filters by status + role middleware |
| **Password security** | Not mentioned | **bcrypt** hashing; never store plain text |
| **Validation / errors** | Not specified | Central error handler + express-validator |
| **Env config** | Not specified | `dotenv` + EB environment properties for RDS |
| **Task #2 services** | SNS/S3/Lambda listed as “later” | Design Task #1 so Task #2 plugs in without rewrite (notification hooks, optional image upload path) |
| **No API contract** | Frontend/backend will diverge across 3 people | REST API contract in Part E — freeze early |
| **No test/deploy checklist** | AWS demos fail without a runbook | Part I deployment + demo checklist |
| **UI consistency** | Three people = three styles | Shared Bootstrap layout, navbar, color tokens (Part F) |

### A.3 Scope boundaries (non-negotiable for Task #1)

**In scope**
- Auth (register, login, logout, profile, role-based access)
- Alerts CRUD + publish/deactivate + public list
- Evacuation centres CRUD + public list
- Preparedness guides CRUD + public list
- Admin dashboard counts
- Responsive Bootstrap UI
- Deploy on Elastic Beanstalk + RDS MySQL

**Out of scope (Task #1)**
- Live weather / rainfall APIs
- Public citizens creating alerts
- Mobile native apps
- Real SMS/email (save for Task #2 SNS)
- Maps with live GPS tracking (static district/address is enough)
- Multi-language (English first; Nepali optional stretch)

### A.4 Success criteria (definition of done)

1. App reachable on public EB URL over HTTPS/HTTP.
2. Public can register, login, view active alerts, centres, guides, profile.
3. Admin can login, see dashboard, create/publish/deactivate alerts, manage centres & guides, list users.
4. DB is Amazon RDS MySQL (not only local).
5. Workload matrix matches each member’s video and owned features.
6. Clean, responsive UI on phone + desktop.

---

## Part B — System Architecture

### B.1 Logical architecture (Task #1)

```
┌─────────────────────────────────────────────────────────────┐
│                     Internet Users                          │
│              (Public browsers / Admin browsers)             │
└────────────────────────────┬────────────────────────────────┘
                             │ HTTPS
                             ▼
┌─────────────────────────────────────────────────────────────┐
│           Amazon Elastic Beanstalk (Node.js platform)       │
│  ┌───────────────────────────────────────────────────────┐  │
│  │  Express app                                          │  │
│  │  • Static: public/ (HTML, CSS, JS, Bootstrap)         │  │
│  │  • API: /api/*  (JSON)                                │  │
│  │  • Views or SPA-style multi-page static + fetch       │  │
│  │  • JWT auth middleware                                │  │
│  │  • Role middleware (admin | public)                   │  │
│  └───────────────────────────────────────────────────────┘  │
└────────────────────────────┬────────────────────────────────┘
                             │ Security group: 3306 from EB only
                             ▼
┌─────────────────────────────────────────────────────────────┐
│              Amazon RDS MySQL (Single-AZ for cost)          │
│         users · alerts · evacuation_centres ·               │
│                  preparedness_guides                        │
└─────────────────────────────────────────────────────────────┘
```

### B.2 Recommended application pattern

**Server-rendered pages are optional.** Fastest team path for this module:

- **Express serves multi-page static HTML** from `public/`
- **JavaScript `fetch()` calls REST JSON APIs** under `/api`
- Same origin → no CORS pain on EB
- Easy to split work: one person owns API routes, another owns HTML pages, or both own a vertical slice

Alternative (if preferred later): EJS templates. Stick to **static HTML + API** unless the team already knows EJS well.

### B.3 Task #2 extension points (design now, implement later)

| Future service | Extension point in Task #1 code |
|----------------|---------------------------------|
| **SNS** | After alert status → `active`, call `notificationService.publishAlert(alert)` (stub no-op now) |
| **S3** | Optional `image_url` on guides later; store keys not blobs in MySQL |
| **Lambda + API Gateway** | Keep alert-publish logic in a service module so it can move to Lambda later |
| **CloudWatch** | Structured `console.log` JSON + EB logs already feed CloudWatch |

---

## Part C — Complete Database Design

### C.1 ER overview

```
users 1───* alerts (created_by)
users (role: public | admin)

evacuation_centres  (independent)
preparedness_guides (independent)
```

### C.2 SQL schema (ready to use)

```sql
-- Flood Guardians schema (MySQL 8.x / Amazon RDS)
-- Charset: utf8mb4 for Nepali text support

CREATE DATABASE IF NOT EXISTS flood_guardians
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE flood_guardians;

-- ─── users ───────────────────────────────────────────────
CREATE TABLE users (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  full_name     VARCHAR(120)  NOT NULL,
  email         VARCHAR(191)  NOT NULL,
  password_hash VARCHAR(255)  NOT NULL,
  phone         VARCHAR(30)   NULL,
  role          ENUM('public', 'admin') NOT NULL DEFAULT 'public',
  is_active     TINYINT(1)    NOT NULL DEFAULT 1,
  created_at    TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_users_email (email),
  KEY idx_users_role (role)
) ENGINE=InnoDB;

-- ─── alerts ──────────────────────────────────────────────
CREATE TABLE alerts (
  id             INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  title          VARCHAR(200)  NOT NULL,
  message        TEXT          NOT NULL,
  level          ENUM('Alert', 'Warning', 'Danger') NOT NULL DEFAULT 'Alert',
  affected_area  VARCHAR(255)  NOT NULL,
  status         ENUM('draft', 'active', 'inactive') NOT NULL DEFAULT 'draft',
  created_by     INT UNSIGNED  NOT NULL,
  published_at   DATETIME      NULL,
  deactivated_at DATETIME      NULL,
  created_at     TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_alerts_user
    FOREIGN KEY (created_by) REFERENCES users(id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  KEY idx_alerts_status (status),
  KEY idx_alerts_level (level),
  KEY idx_alerts_published (published_at)
) ENGINE=InnoDB;

-- ─── evacuation_centres ──────────────────────────────────
CREATE TABLE evacuation_centres (
  id             INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name           VARCHAR(200)  NOT NULL,
  address        VARCHAR(255)  NOT NULL,
  district       VARCHAR(100)  NOT NULL,
  capacity       INT UNSIGNED  NULL,
  contact_number VARCHAR(30)   NULL,
  status         ENUM('active', 'inactive') NOT NULL DEFAULT 'active',
  created_at     TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_centres_status (status),
  KEY idx_centres_district (district)
) ENGINE=InnoDB;

-- ─── preparedness_guides ─────────────────────────────────
CREATE TABLE preparedness_guides (
  id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  title      VARCHAR(200)  NOT NULL,
  content    MEDIUMTEXT    NOT NULL,
  category   VARCHAR(100)  NOT NULL DEFAULT 'General',
  is_published TINYINT(1)  NOT NULL DEFAULT 1,
  created_at TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_guides_category (category)
) ENGINE=InnoDB;

-- ─── seed admin (change password after first login) ──────
-- password: Admin@123  (bcrypt hash must be generated by app seed script)
-- INSERT will be done via node scripts/seed.js after bcrypt hash is created.
```

### C.3 Alert status machine

```
[create] → draft
              │
              │ publish (admin)
              ▼
            active  ←── (only active shown to public)
              │
              │ deactivate (admin)
              ▼
           inactive

Rules:
- Edit allowed on draft and inactive (and optionally active with caution)
- Publish sets status=active, published_at=NOW()
- Deactivate sets status=inactive, deactivated_at=NOW()
- Public API: WHERE status = 'active' only
```

### C.4 Seed data (for demos)

- 1 admin user (team credentials for marking)
- 2–3 sample public users
- 3 alerts (one of each level; at least 1 active)
- 5 evacuation centres across different districts (e.g. Kathmandu, Bhaktapur, Chitwan, Banke, Morang)
- 4 preparedness guides (Before flood, During flood, After flood, Emergency kit)

---

## Part D — Recommended Folder Structure

```
Flood Guardians/
├── package.json
├── package-lock.json
├── .env.example                 # never commit real secrets
├── .env                         # local only (gitignored)
├── .gitignore
├── .ebextensions/               # optional EB config
│   └── nodecommand.config
├── .platform/                   # optional EB platform hooks
├── README.md
├── DEVELOPMENT_PLAN.md          # this document
├── docs/
│   ├── API.md                   # endpoint contract
│   ├── WORKLOAD_MATRIX.md
│   └── DEPLOYMENT.md
├── sql/
│   ├── schema.sql
│   └── seed.sql                 # optional raw SQL; prefer scripts/seed.js
├── scripts/
│   ├── seed.js                  # create admin + sample data
│   └── create-admin.js
├── server.js                    # entry point (or bin/www)
├── src/
│   ├── app.js                   # express app setup
│   ├── config/
│   │   ├── db.js                # mysql2 pool
│   │   └── env.js               # validated env vars
│   ├── middleware/
│   │   ├── auth.js              # verify JWT
│   │   ├── role.js              # requireAdmin / requireAuth
│   │   └── errorHandler.js
│   ├── routes/
│   │   ├── index.js             # mount all routers
│   │   ├── auth.routes.js       # Sulav
│   │   ├── users.routes.js      # Sulav (profile) + Sujit (list users)
│   │   ├── alerts.routes.js     # Sujit
│   │   ├── dashboard.routes.js  # Sujit
│   │   ├── centres.routes.js    # Saroj
│   │   └── guides.routes.js     # Saroj
│   ├── controllers/
│   │   ├── auth.controller.js
│   │   ├── users.controller.js
│   │   ├── alerts.controller.js
│   │   ├── dashboard.controller.js
│   │   ├── centres.controller.js
│   │   └── guides.controller.js
│   ├── services/                # business logic (optional but recommended)
│   │   ├── auth.service.js
│   │   ├── alert.service.js
│   │   └── notification.service.js  # stub for Task #2 SNS
│   └── utils/
│       ├── jwt.js
│       └── validators.js
└── public/                      # frontend
    ├── css/
    │   └── style.css            # shared theme
    ├── js/
    │   ├── api.js               # fetch wrapper + JWT header
    │   ├── auth.js              # login/register/logout helpers
    │   ├── navbar.js
    │   └── utils.js
    ├── index.html               # Home
    ├── register.html
    ├── login.html
    ├── alerts.html              # public active alerts
    ├── centres.html
    ├── guides.html
    ├── profile.html
    └── admin/
        ├── login.html           # optional; can redirect to /login.html
        ├── dashboard.html       # Sujit
        ├── alerts.html          # Sujit manage
        ├── alert-form.html      # Sujit create/edit
        ├── centres.html         # Saroj
        ├── centre-form.html     # Saroj
        ├── guides.html          # Saroj
        ├── guide-form.html      # Saroj
        └── users.html           # Sujit (basic list)
```

### D.1 Ownership of folders (minimize merge conflicts)

| Member | Primary ownership |
|--------|-------------------|
| **Sulav** | `auth.*`, `users` profile routes, public HTML: register/login/profile/alerts view, `public/js/auth.js` |
| **Sujit** | `alerts.*`, `dashboard.*`, admin alerts + dashboard + users pages |
| **Saroj** | `centres.*`, `guides.*`, admin centres/guides pages + public centres/guides HTML |
| **Shared (agree once)** | `app.js`, `db.js`, middleware, `style.css`, navbar, `package.json` — change via short team sync |

---

## Part E — REST API Contract (freeze this early)

Base URL: `/api`  
Auth header: `Authorization: Bearer <token>`  
JSON only. Standard error shape:

```json
{ "success": false, "message": "Human readable error" }
```

Success shape:

```json
{ "success": true, "data": { ... } }
```

### E.1 Auth (Sulav)

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/api/auth/register` | No | Register public user |
| POST | `/api/auth/login` | No | Login any role → JWT + user |
| GET | `/api/auth/me` | Yes | Current user from token |
| POST | `/api/auth/logout` | Optional | Client discards token (stateless JWT) |

**Register body:** `{ full_name, email, password, phone? }`  
**Login body:** `{ email, password }`  
**Login response:** `{ token, user: { id, full_name, email, role } }`

### E.2 Profile (Sulav)

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/api/users/me` | Yes | Profile |
| PUT | `/api/users/me` | Yes | Update name/phone (not role) |

### E.3 Alerts (Sujit)

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/api/alerts` | No* | Public: active only. Admin query `?status=` all |
| GET | `/api/alerts/:id` | No* | Public if active; admin any |
| POST | `/api/alerts` | Admin | Create (default draft) |
| PUT | `/api/alerts/:id` | Admin | Edit fields |
| PATCH | `/api/alerts/:id/publish` | Admin | → active |
| PATCH | `/api/alerts/:id/deactivate` | Admin | → inactive |
| DELETE | `/api/alerts/:id` | Admin | Optional; prefer deactivate |

\*Public endpoints unauthenticated; admin list needs admin for non-active filters.

### E.4 Dashboard (Sujit)

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/api/admin/dashboard` | Admin | `{ totalAlerts, activeWarnings, totalUsers, centresCount?, guidesCount? }` |

Counts:
- `totalAlerts` = all rows in alerts
- `activeWarnings` = status = 'active' (or level Warning+Danger — document choice; recommend **all active**)
- `totalUsers` = count users where role = 'public' (or all users — pick one and stick to it)

### E.5 Evacuation centres (Saroj)

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/api/centres` | No | Public: active only |
| GET | `/api/centres/:id` | No | Detail |
| POST | `/api/centres` | Admin | Create |
| PUT | `/api/centres/:id` | Admin | Edit |
| PATCH | `/api/centres/:id/status` | Admin | active/inactive |
| DELETE | `/api/centres/:id` | Admin | Optional |

### E.6 Guides (Saroj)

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/api/guides` | No | Public list (published) |
| GET | `/api/guides/:id` | No | Detail |
| POST | `/api/guides` | Admin | Create |
| PUT | `/api/guides/:id` | Admin | Edit |
| DELETE | `/api/guides/:id` | Admin | Delete |

### E.7 Admin users list (Sujit)

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/api/admin/users` | Admin | Basic list: id, full_name, email, phone, role, created_at |

---

## Part F — Page-by-Page Breakdown (by member)

### F.1 Sulav Maharjan — Public User · Auth + Public UI

| Page | Route (static) | Behavior | Unique feature link |
|------|----------------|----------|---------------------|
| Home | `/` `index.html` | Hero, CTA Login/Register, summary of latest active alerts (fetch 3) | Supports public UX |
| Register | `/register.html` | Form → POST register → redirect login | **Feature 1: Registration** |
| Login | `/login.html` | Form → POST login → store JWT → redirect by role | **Feature 1: Login** |
| Active Alerts | `/alerts.html` | Cards by level (color-coded), area, published time | **Feature 2: View alerts** |
| Profile | `/profile.html` | Show/edit name, phone, email (read-only email) | **Feature 2: Profile** |

**Navbar (public):** Home | Alerts | Centres | Guides | Login / Profile | Logout  

**Acceptance criteria (Sulav)**
- [ ] Register validates email uniqueness and password min length (8+)
- [ ] Login returns JWT; wrong password shows clear error
- [ ] Role `admin` after login goes to `/admin/dashboard.html`
- [ ] Role `public` goes to home or alerts
- [ ] Alerts page shows only `status=active`
- [ ] Level colors: Alert=blue/info, Warning=yellow/amber, Danger=red
- [ ] Logout clears token and returns to home

### F.2 Sujit Waiba — Authority Admin · Alerts + Dashboard

| Page | Route | Behavior | Unique feature link |
|------|-------|----------|---------------------|
| Admin Dashboard | `/admin/dashboard.html` | KPI cards: total alerts, active, users | **Feature 2: Dashboard** |
| Manage Alerts | `/admin/alerts.html` | Table of all alerts + filters + actions | **Feature 1: Alerts** |
| Create/Edit Alert | `/admin/alert-form.html?id=` | Form: title, message, level, area, save draft / publish | **Feature 1** |
| View Users | `/admin/users.html` | Simple table of registered users | Supporting admin |

**Admin navbar:** Dashboard | Alerts | Centres | Guides | Users | Logout  

**Acceptance criteria (Sujit)**
- [ ] Only `role=admin` can access admin pages (redirect if not)
- [ ] Create alert as draft
- [ ] Publish sets active + published_at
- [ ] Deactivate hides from public
- [ ] Dashboard numbers match DB
- [ ] Users list loads without passwords

### F.3 Saroj — Authority Admin · Content Management

| Page | Route | Behavior | Unique feature link |
|------|-------|----------|---------------------|
| Public Centres | `/centres.html` | Cards/table: name, district, capacity, contact | Supports public |
| Admin Centres | `/admin/centres.html` | List + activate/deactivate | **Feature 1** |
| Centre form | `/admin/centre-form.html` | Add/edit fields | **Feature 1** |
| Public Guides | `/guides.html` | List by category; expand/detail | Supports public |
| Admin Guides | `/admin/guides.html` | List + delete | **Feature 2** |
| Guide form | `/admin/guide-form.html` | Add/edit title, category, content | **Feature 2** |

**Acceptance criteria (Saroj)**
- [ ] Public only sees active centres
- [ ] Admin can toggle centre status
- [ ] Guides support categories (Before / During / After / Kit)
- [ ] Delete guide removes from public list
- [ ] Forms validate required fields

---

## Part G — Workload Matrix (for marks + videos)

| Member | Owned role | Unique features (must demo alone) | Main files | Backend | Frontend | AWS contribution |
|--------|------------|-----------------------------------|------------|---------|----------|------------------|
| **Sujit Waiba** | Authority Admin | 1) Create & Publish Early Warnings 2) Admin Dashboard | alerts routes/controllers, dashboard, admin alert pages | Alerts + dashboard + users list APIs | Admin alerts + dashboard + users UI | Lead EB app deploy (or co-lead) |
| **Sulav Maharjan** | Public User | 1) Registration & Login 2) View Active Alerts + Profile | auth routes, profile, public auth/alert pages | Auth + profile APIs | Register, login, alerts, profile, home | Auth env secrets on EB; JWT config |
| **Saroj** | Authority Admin | 1) Manage Evacuation Centres 2) Manage Preparedness Guides | centres + guides routes/controllers + pages | Centres + guides APIs | Public + admin centres/guides UI | Help RDS schema/seed; content data |

**Shared (document in matrix as “collaborative”)**
- Project scaffolding, DB schema design, shared CSS/navbar, final integration testing, README

**Video tip:** Each member records screen on the **deployed AWS URL**, showing only their two unique features end-to-end, plus a 30-second architecture mention.

---

## Part H — Development Sequence (sprint plan)

Assume ~4–5 weeks total. Adjust to your submission date.

### Phase 0 — Day 1 (all together, 2–4 hours)

1. Create GitHub private repo; add all members.
2. Initialize Node project (`npm init`), install deps:
   - `express`, `mysql2`, `bcryptjs`, `jsonwebtoken`, `dotenv`, `cors`, `express-validator`, `helmet`, `morgan`
   - dev: `nodemon`
3. Agree branch strategy: `main` + feature branches `feature/auth`, `feature/alerts`, etc.
4. Commit folder skeleton + `.env.example` + schema.sql
5. Install local MySQL or use Docker MySQL for local dev.

### Phase 1 — Foundation (Days 2–3) — Shared + Sulav start

1. `db.js` connection pool working locally
2. Run `schema.sql`
3. Auth middleware + JWT utils
4. Register + Login API + pages (Sulav)
5. Seed admin user script
6. Shared navbar + CSS theme (one person owns first version)

**Exit gate:** Admin and public can login; JWT stored; protected route rejects missing token.

### Phase 2 — Admin Alerts + Dashboard (Days 4–6) — Sujit

1. Alerts CRUD + publish/deactivate APIs
2. Admin alert list + form pages
3. Dashboard API + page
4. Admin users list
5. Admin layout guard in JS (check role)

**Exit gate:** Admin creates and publishes alert; it appears for public API.

### Phase 3 — Content modules (Days 4–6 parallel) — Saroj

1. Centres API + admin/public pages
2. Guides API + admin/public pages
3. Seed sample districts/guides

**Exit gate:** Public pages show centres and guides; admin can change them.

### Phase 4 — Public polish (Days 7–8) — Sulav + all

1. Home page with latest alerts
2. Profile edit
3. Empty states, loading spinners, error toasts
4. Responsive check (Bootstrap grid)
5. Level badges and Nepal-focused copy

### Phase 5 — Integration (Days 9–10) — all

1. Merge features; fix conflicts
2. End-to-end walkthrough as public and as admin
3. Fix bugs; consistent API response shape
4. Security pass: no password in responses, admin routes protected, SQL parameterized

### Phase 6 — AWS (Days 11–14) — all present

1. Create AWS account / use academy account
2. Create RDS MySQL (publicly accessible **only if** required for student setup; better: private + EB same VPC)
3. Run schema + seed against RDS
4. Create EB Node.js environment
5. Set env vars: `DB_HOST`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `JWT_SECRET`, `NODE_ENV=production`
6. Deploy (`eb deploy` or zip upload)
7. Open security groups correctly (EB → RDS 3306; EB 80/443)
8. Smoke test full flow on live URL

### Phase 7 — Submission pack (Days 15–16)

1. Finalize WORKLOAD_MATRIX.md
2. Record individual videos
3. Screenshots of AWS console (EB, RDS)
4. README with run local + run AWS
5. Freeze `main`; tag `v1.0-task1`

---

## Part I — AWS Deployment Checklist

### I.1 RDS

- [ ] Engine: MySQL 8.x
- [ ] Instance: `db.t3.micro` (free tier if available)
- [ ] DB name: `flood_guardians`
- [ ] Master username/password stored in password manager + EB env
- [ ] Security group: inbound 3306 from EB security group only
- [ ] Parameter: timezone optional; charset utf8mb4
- [ ] Run `schema.sql` via MySQL Workbench / bastion / temporary public access then lock down

### I.2 Elastic Beanstalk

- [ ] Platform: Node.js 18 or 20
- [ ] Single instance (cost) or load-balanced (optional)
- [ ] Environment properties set for DB + JWT
- [ ] `npm start` → `node server.js` (or as in package.json)
- [ ] Health check path: `/` or `/api/health`
- [ ] Confirm app connects to RDS (check EB logs)

### I.3 Health endpoint (add in Phase 1)

```
GET /api/health → { "success": true, "db": "up" }
```

### I.4 Common EB failures

| Symptom | Likely cause |
|---------|----------------|
| 502 Bad Gateway | App crash on start; missing env; wrong start script |
| DB connection refused | SG, wrong host, RDS not available |
| Works local only | Hardcoded `localhost`; forgot env vars |
| Auth broken after deploy | Different `JWT_SECRET` or client using wrong URL |

---

## Part J — UI / UX Guidelines (keep one look)

### J.1 Theme tokens

| Token | Value | Use |
|-------|-------|-----|
| Primary | Deep teal/blue `#0B6E4F` or Bootstrap `primary` customized | Navbar, buttons |
| Danger | Bootstrap danger | Danger-level alerts |
| Warning | Bootstrap warning | Warning-level |
| Info | Bootstrap info | Alert-level |
| Background | Light gray `#f5f7fa` | Page body |
| Cards | White + soft shadow | Content |

### J.2 Alert level badges

- **Alert** → `badge bg-info`
- **Warning** → `badge bg-warning text-dark`
- **Danger** → `badge bg-danger`

### J.3 Accessibility & polish

- Form labels always present
- Disable submit button while request in flight
- Show toast/alert on success and failure
- Mobile: collapse navbar

### J.4 Copy tone

Practical, calm, official — e.g. “Flood early warning for communities across Nepal.” Avoid panic language in chrome UI; reserve urgency for Danger messages.

---

## Part K — Security Baseline (student-appropriate)

1. Passwords hashed with **bcrypt** (cost 10).
2. JWT secret from environment, min 32 random chars.
3. Parameterized SQL only (`mysql2` placeholders) — **never** string-concat user input.
4. `helmet()` for basic headers.
5. Rate-limit login optional (`express-rate-limit`) if time allows.
6. Never return `password_hash` in any API.
7. Admin middleware on all `/api/admin/*` and mutating centre/guide/alert routes.
8. Frontend: hide admin nav unless `role === 'admin'`; **backend still enforces**.

---

## Part L — Testing Plan (manual is enough for marks)

### Public flows
1. Register new user → login → see profile  
2. Open Active Alerts without login (read-only OK)  
3. View centres and guides without login  

### Admin flows
1. Login as admin → dashboard numbers  
2. Create draft alert → not visible publicly  
3. Publish → visible publicly with correct level  
4. Deactivate → disappears from public  
5. Add centre → visible; deactivate → hidden  
6. Add guide → visible; delete → gone  
7. View users list  

### Negative tests
1. Public user cannot POST `/api/alerts`  
2. Invalid JWT rejected  
3. Duplicate email on register  

---

## Part M — Deliverables Checklist

| Deliverable | Owner |
|-------------|-------|
| Working app on EB | Team |
| RDS with real data | Team |
| GitHub repo with clear commits per member | Each |
| Workload matrix document | Team lead fills, all agree |
| Individual demo videos | Each |
| README (local + AWS) | Team |
| AWS screenshots (EB env, RDS instance) | Team |
| This development plan followed | Team |

---

## Part N — Immediate Next Actions (start coding)

Do these **in order** when you say “start building”:

1. Scaffold `package.json`, Express app, folder structure  
2. Add `sql/schema.sql` + `src/config/db.js`  
3. Implement auth (register/login/JWT) — unblocks everyone  
4. Seed admin  
5. Parallel tracks: Sujit alerts/dashboard · Saroj centres/guides · Sulav public pages  
6. Integrate · AWS · videos  

---

## Part O — Risk Register

| Risk | Likelihood | Impact | Mitigation |
|------|------------|--------|------------|
| Merge conflicts late | High | Medium | Own files; merge every 2 days |
| AWS free-tier / billing | Medium | High | Use academy account; single-instance; stop envs after demo |
| RDS connectivity from EB | High | High | Same VPC/region; SG rules; test health early |
| One member blocked on shared auth | Medium | High | Finish auth first (Phase 1) before parallel work |
| Feature creep (maps, SMS) | Medium | Medium | Freeze Task #1 scope; park ideas for Task #2 |
| Video ≠ matrix | Medium | High (marks) | Matrix frozen before recording |

---

## Appendix — package.json scripts (target)

```json
{
  "name": "flood-guardians",
  "version": "1.0.0",
  "main": "server.js",
  "scripts": {
    "start": "node server.js",
    "dev": "nodemon server.js",
    "seed": "node scripts/seed.js"
  },
  "engines": {
    "node": ">=18"
  }
}
```

### .env.example

```
PORT=3000
NODE_ENV=development

DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=flood_guardians

JWT_SECRET=change_me_to_long_random_string
JWT_EXPIRES_IN=1d

# Optional later Task #2
# SNS_TOPIC_ARN=
# AWS_REGION=ap-south-1
```

---

## Summary decision log

| Decision | Choice | Rationale |
|----------|--------|-----------|
| Auth | JWT Bearer | Stateless; EB multi-instance friendly |
| Frontend | Multi-page HTML + Bootstrap 5 + fetch | Fast, no React build pipeline on EB |
| DB | MySQL on RDS | Module requirement |
| Hosting | Elastic Beanstalk | Student-recommended, Node-native |
| Alert statuses | draft / active / inactive | Clear publish workflow |
| Roles | `public` \| `admin` | Matches plan |
| Public alert visibility | `active` only | Authority-driven principle |
| Task #2 | Stub notification service | Zero rewrite later |

---

**This plan is implementation-ready.**  
When you want to proceed, reply with one of:

- **`scaffold`** — create full folder structure, package.json, schema, Express skeleton, shared CSS  
- **`scaffold + auth`** — also implement Sulav’s auth module end-to-end  
- **`build all`** — implement the full Task #1 system (all features) ready for local run  

Recommended first step: **`scaffold + auth`**, then parallel feature work.
