# Flood Guardians – Nepal Flood Early Warning System

Cloud-based web application for **CT071-3-3-DDAC**. Authority admins issue flood early warnings; public users view alerts, evacuation centres, and safety guides.

**Team:** Sujit Waiba · Sulav Maharjan · Saroj

**Full current system plan (user flows, stack, API, database):** [docs/SYSTEM.md](docs/SYSTEM.md)

## Tech stack

| Layer | Technology |
|-------|------------|
| Frontend | HTML, CSS, Bootstrap 5, JavaScript |
| Backend | Node.js, Express |
| Database | MySQL (local) → Amazon RDS |
| Auth | JWT + bcrypt · optional Google / Gmail |
| Notices | Amazon SNS (optional) — email when a warning is published |
| Deploy | Amazon Elastic Beanstalk + RDS |

## Features

### Public
- Register / login / profile — **real Gmail addresses accepted**
- Optional **Continue with Google** when `GOOGLE_CLIENT_ID` is set
- View active early warnings (Alert / Warning / Danger)
- View evacuation centres (filter by district)
- View preparedness guides

### Admin
- Dashboard (counts + recent alerts)
- Create / edit / publish / deactivate alerts
- Manage evacuation centres
- Manage preparedness guides
- View registered users

## Quick start (local)

### Option A – Ephemeral MySQL (no system root password needed)

```bash
cd "Flood Guardians"
npm install
npm run dev:memory
```

Opens on [http://localhost:3000](http://localhost:3000).

### Option B – System MySQL

```bash
cd "Flood Guardians"
npm install
bash scripts/setup-local-mysql.sh
npm run dev
```

### Demo accounts

| Role | Email | Password |
|------|-------|----------|
| Admin | `admin@floodguardians.np` | `Admin@123` |
| Public | `ram@example.com` | `User@1234` |

You can also register with any real Gmail (`you@gmail.com`).

## Deploy

See [docs/SYSTEM.md](docs/SYSTEM.md) for how the live app works, and [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for the video-ready AWS steps (EB + RDS + optional SNS email). Short deploy version:

1. Create RDS MySQL (database name `flood_guardians`).
2. Create an Elastic Beanstalk Node.js environment.
3. Set `DB_*`, `JWT_SECRET` (32+ chars), `NODE_ENV=production`, `DB_SSL=true`.
4. Optional: set `GOOGLE_CLIENT_ID` for Google sign-in.
5. Deploy with `npm run pack:eb` and upload `flood-guardians-eb.zip`.
6. First boot creates tables and the officer login if the database is empty.

## Project structure

```
server.js
src/           # Express app, routes, controllers, middleware
public/        # HTML + CSS + JS (public + admin pages)
sql/           # schema.sql
scripts/       # seed + local helpers + EB zip
docs/          # API notes, workload, deployment
```

## API overview

| Method | Path | Access |
|--------|------|--------|
| GET | `/health` | Public liveness |
| GET | `/api/health` | Public + DB check |
| GET | `/api/config` | Public (Google client id if set) |
| POST | `/api/auth/register` | Public |
| POST | `/api/auth/login` | Public |
| POST | `/api/auth/google` | Public (needs `GOOGLE_CLIENT_ID`) |
| GET | `/api/auth/me` | Auth |
| GET/PUT | `/api/users/me` | Auth |
| GET | `/api/alerts` | Public (active only) |
| POST/PUT/PATCH/DELETE | `/api/alerts…` | Admin |
| GET | `/api/admin/dashboard` | Admin |
| GET | `/api/admin/users` | Admin |
| CRUD | `/api/centres` | Public read / Admin write |
| CRUD | `/api/guides` | Public read / Admin write |

## Workload (unique features)

| Member | Unique features |
|--------|-----------------|
| **Sujit Waiba** | Create & publish alerts · Admin dashboard |
| **Sulav Maharjan** | Registration & login · View alerts + profile |
| **Saroj** | Evacuation centres · Preparedness guides |

## AWS (Task #1)

```
Internet → Elastic Beanstalk (Node/Express) → Amazon RDS MySQL
```
