# Assignment track — where we are vs the official PDFs

Read from:

- `2. CT071-3-3-DDAC - Group Project- Question_Background_VE1.pdf`
- `2.1 Task #1 … Cloud Database Services.pdf`
- `2.2 Task #2 … Integration and Monitoring.pdf`
- `4.1 Task #1 Marking Scheme`
- `4.2 Task #2 Marking Scheme`

Topic: **Problem background #4 — Flooding.**  
Product: Flood Guardians (early warnings, shelters, household steps). That matches the brief.

---

## Marks you are chasing

| Piece | Marks | When | What they want |
|-------|-------|------|----------------|
| Task #1 group system + 20 min video | 15 | Week 11 | Working UI, security, **RDS**, **deployed on EB or EC2** |
| Task #1 individual 5 min video | 15 | Week 11 | Your 2 unique features, camera on, matches matrix |
| Task #2 serverless + report | 20 | Week 14 | Lambda + API Gateway + SNS/S3/SQS + CloudWatch + Word report |

**Record and deploy now = Task #1 only.**  
Do not wait for Lambda to submit Task #1.

---

## Task #1 — current vs required

| Requirement | Official text | Current system | Action |
|-------------|---------------|----------------|--------|
| 3–4 students | Rules | Sujit, Sulav, Saroj | None |
| One distinct role + **2 unique features** each | Rules 7–8 | Matrix already unique | Demo only those |
| Workload matrix as **image** | Task #1 submission | We have Markdown | Screenshot `docs/workload-matrix.html` |
| Responsive HTML/CSS/JS | Task #1 notes | Yes | None |
| ≥1 AWS database (RDS or DynamoDB) | Task #1 notes | Code ready, **not live until you create RDS** | Deploy RDS |
| Deploy EB **or** EC2 | Task #1 notes | EB files ready (`Procfile`, pack script) | Create EB env |
| Interactive system, few/no bugs | Marking 12–15 | Local app works | Test on live URL |
| UI polished | Distinction: outstanding UI | Day/dark, frost, rewritten copy | Record on live URL |
| Security | Distinction: rigorous | JWT, bcrypt, helmet, rate limit, param SQL | Do not show `.env` |
| Cloud DB configured properly | Distinction | Needs real RDS | Follow `docs/DEPLOYMENT.md` A–B |
| App deployed, cloud-optimised | Distinction | Needs live EB URL | Deploy first, then record |
| Group video ≤20 min, cameras on, 1x speed, ≤150MB | Task #1 | Script in `docs/VIDEO_SCRIPT.md` | Record |
| Individual ≤5 min, name `G1_tp000001_Contribution.mp4` | Task #1 | Scripts per person | Record |
| ZIP `G1_Task_1_System Submission.zip` | Task #1 | `scripts/pack-task1.sh` | Run before Moodle |

**Task #1 code is on track.** The remaining work is **AWS create + record**, not a rewrite.

---

## Task #2 — current vs required (deploy in the same AWS week)

| Requirement | Official text | Current system | You still do in AWS |
|-------------|---------------|----------------|---------------------|
| Serverless + microservices | Task #2 §2 | Two Lambdas, one code: HTTP API + SQS worker | `bash scripts/deploy-task2.sh` |
| API Gateway + Lambda | Must use | `template.yaml` HttpApi `POST /notify` | Deploy SAM stack |
| SNS + SQS + S3 | Must use ≥1 | All three wired | Copy stack outputs into EB |
| CloudWatch | §3 | Lambda JSON logs (`delivered`, `ms`) | Screenshot log streams |
| Architecture diagram + Word report | §1, §4 | Not written | After stack is live |

---

## Unique features (do not overlap on camera)

| Member | Role | Feature 1 (alone) | Feature 2 (alone) |
|--------|------|-------------------|-------------------|
| **Sujit Waiba** | Officer | Create / publish / take down warnings | Dashboard numbers |
| **Sulav Maharjan** | Public | Register + sign in (Gmail) | See live warnings + own profile |
| **Saroj** | Officer | Shelters add / open / close | Guides add / edit / remove |

Shared (say “team”): theme, nav, RDS, EB deploy, SNS hook.

---

## What we changed in the repo to stay on the official track

- This file (honest map to the PDFs)
- `docs/workload-matrix.html` — open and screenshot for Moodle
- `docs/VIDEO_SCRIPT.md` — 20 min + 5 min, cameras, 1x
- `scripts/pack-task1.sh` — Moodle zip name
- `lambda/notify/` — ready for Task #2 (do not need it to record Task #1)
