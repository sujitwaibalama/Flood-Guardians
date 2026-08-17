# Video scripts — Task #1 (from the official brief)

Rules you will lose marks for: over 20 / 5 minutes, sped-up playback, camera off, file too big, name wrong.

Record on the **live Elastic Beanstalk URL**, not only localhost.  
**Include a screen recording of the AWS deploy** (Sujit drives). Pause during RDS wait.

Team of **3** (official): **Sujit Waiba Lama**, **Sulav Maharjan**, **Saroj**.

Officer: `admin@floodguardians.np` / `Admin@123`

Full clock, screenshot list, and documentation order: `docs/Flood_Guardians_Full_Deploy_and_Video_Guide.pdf`

---

## Group video — 20 minutes max  
File: `G1_Task_1_System Demonstration.mp4` · ≤150MB · all cameras on

| Min | Who | What |
|-----|-----|------|
| 0:00–1:20 | All | Names, 3-person team is allowed, topic = flood (problem #4) |
| 1:20–5:20 | Sujit | **Deploy screen-record:** RDS Available + endpoint, Beanstalk zip + env vars (blur secrets), SG 3306, `/health` + `/api/health` |
| 5:20–9:00 | Sulav | Public: register Gmail, sign in, warnings, shelter, guide, profile |
| 9:00–13:10 | Sujit | Officer: dashboard, draft (hidden), publish (visible), deactivate |
| 13:10–17:10 | Saroj | Shelter add/close, guide add/edit, public pages |
| 17:10–19:20 | All | Security + “SNS is Task #2” |
| 19:20–20:00 | All | Close |

---

## Individual videos — 5 minutes max each  
File: `G1_<studentID>_Contribution.mp4` · ≤100MB · camera on · follow the matrix

### Sujit Waiba Lama (warnings + dashboard + deploy extra)

1. Matrix: unique (1) warnings (2) dashboard. Extra: deploy + documentation.
2. **~75s AWS deploy screen-record** (RDS, EB, /health).
3. Dashboard → draft → publish → deactivate.
4. Point at `alerts` controller. Stop before 5:00.

### Sulav Maharjan (public)

1. Matrix: register/login, warnings + profile.
2. Register Gmail. Sign out. Sign in.
3. Warnings filter. Profile phone.
4. Point at `auth` / `register.html`.

### Saroj (shelters + guides)

1. Matrix: shelters, guides.
2. Add shelter → public. Close → gone.
3. Add/edit guide → public Guides.
4. Point at `centres` / `guides` files.

---

## After recording

1. Screenshot `docs/workload-matrix.html` → Moodle image.
2. Fill `docs/evidence/task1/` (see PDF Part 7).
3. Write `G1_Task_1_Group_Documentation.docx` (PDF Part 7.4).
4. `bash scripts/pack-task1.sh` → zip for Moodle.
5. Do **not** put `.env` or `node_modules` in the zip.
