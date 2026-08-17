# Deploy Flood Guardians (video-ready)

Official PDF map: [ASSIGNMENT_TRACK.md](ASSIGNMENT_TRACK.md) · Video words: [VIDEO_SCRIPT.md](VIDEO_SCRIPT.md) · Matrix screenshot: open [workload-matrix.html](workload-matrix.html)

**Task #1 (required for submission):** Elastic Beanstalk + RDS  
**Task #2 (included, optional to switch on):** Amazon SNS email when a warning is published, plus staff “Email” page

The website **runs without SNS**. Turn SNS on when you want Gmail inboxes to receive notices.

```
People
  → Elastic Beanstalk (this Node app, on EC2)
       → Amazon RDS MySQL
       → Amazon SNS  (optional)  → email to confirmed Gmail addresses
```

You do **not** create EC2 by hand. Elastic Beanstalk is EC2 plus deploy.

---

## Officer publish workflow (what you show after deploy)

In this app, **officer = admin** (`admin@floodguardians.np`). Public accounts cannot publish.

1. Open the live EB URL → **Sign in**.
2. Email `admin@floodguardians.np` · password `Admin@123`.
3. Land on **Staff → Overview**.
4. Click **New warning** (or **Warnings** → **New warning**).
5. Fill **Title**, **Level** (Alert / Warning / Danger), **Affected area**, **Message**.
6. Choose one:
   - **Save draft** — stored as `draft`. Public **Warnings** page does **not** show it. No email.
   - **Save & publish** — stored as `active`. Public page shows it immediately. Email send starts automatically.
7. Or save a draft first, then on **Warnings** click **Publish**. Same result as Save & publish.
8. To take it down: **Deactivate**. It leaves the public board. No extra email is sent.
9. Optional extra: **Email** page — type a custom subject/message (not required for a flood warning).

After publish (if AWS notify env vars are set):

```
Officer clicks Publish
        → Express on Elastic Beanstalk
        → SQS (or Lambda URL, or SNS directly)
        → Lambda emails via SNS + stores a JSON copy in S3
```

If those env vars are not set yet, publish still works. The public board updates. Email is skipped. That is enough for Task #1.

---

## A. Amazon RDS

1. Region: `ap-south-1` (or the same region you will use for EB).
2. Create MySQL 8.x, instance `db.t3.micro`.
3. DB name: `flood_guardians`.
4. Same VPC as Elastic Beanstalk.
5. Security group inbound **3306** from the **EB security group only**.
6. You do **not** have to run `schema.sql` or `npm run seed` from your laptop. On first start the app:
   - creates the four tables if they are missing
   - if the database is empty, creates the officer account and demo warnings / shelters / guides

   Optional (only if you can reach RDS from your laptop): `mysql … < sql/schema.sql` then `npm run seed`. Seed **wipes** existing rows — do not run it on a live populated database.

Demo officer: `admin@floodguardians.np` / `Admin@123`

The app also adds missing columns on boot (`notify_status`, `sns_subscription_arn`, …).

---

## B. Elastic Beanstalk

1. Create application **flood-guardians**, platform **Node.js 18 or 20**.
2. Health check path: `/health`
3. Environment properties:

| Key | Required | Value |
|-----|----------|--------|
| `NODE_ENV` | Yes | `production` |
| `DB_HOST` | Yes | RDS endpoint |
| `DB_PORT` | Yes | `3306` |
| `DB_USER` | Yes | master user |
| `DB_PASSWORD` | Yes | master password |
| `DB_NAME` | Yes | `flood_guardians` |
| `DB_SSL` | Yes on RDS | `true` |
| `JWT_SECRET` | Yes | 32+ random characters |
| `JWT_EXPIRES_IN` | No | `1d` |
| `AWS_REGION` | For email | `ap-south-1` |
| `SNS_TOPIC_ARN` | For email | from step C |
| `GOOGLE_CLIENT_ID` | No | only if you want Google sign-in |

4. Deploy **without** `node_modules` or `.env`:

```bash
bash scripts/pack-eb.sh
# Upload flood-guardians-eb.zip in the EB console
# or: eb init && eb create && eb deploy
```

5. Open `http://<eb-url>/health` → `ok`  
   Open `http://<eb-url>/api/health` → `"db":"up"` (`"sns":"off"` until step C).

---

## C. Amazon SNS (email to users)

Do this after the site is up, then record the email part of the video.

1. SNS → Create topic → **Standard** → name `flood-guardians-warnings`.
2. Copy the topic ARN.
3. Attach `aws/sns-iam-policy.json` to the **Elastic Beanstalk instance role**  
   (IAM → Roles → `aws-elasticbeanstalk-ec2-role` → add the policy, put your real ARN in `Resource`).
4. Set `SNS_TOPIC_ARN` and `AWS_REGION` on the EB environment. Restart / redeploy.
5. `/api/health` should now show `"sns":"ready"`.
6. Staff → **Email** → **Invite people who are not on the list**.  
   Each person gets an Amazon “Subscription Confirmation” mail. They **must click Confirm**.
7. Publish a warning, or write a notice on the Email page. Confirmed addresses receive it.

Without step 6, SNS has nobody to mail. That is normal.

**Local laptop:** you can put `AWS_ACCESS_KEY_ID` / `AWS_SECRET_ACCESS_KEY` in `.env`. On EB, use the instance role instead.

---

## D. What to show in the video

1. Live EB URL loads. Theme toggle works.
2. Register with a real Gmail (or sign in as officer).
3. Officer: create a warning as draft → public page does **not** show it → publish → it appears.
4. Shelters + guides on the public site.
5. Dashboard counts.
6. Architecture (20–30s): “EB on EC2, RDS for data, SNS for email.”
7. If SNS is on: Email page → send notice → show the Gmail (after confirm).

---

## E. Common failures

| What you see | Fix |
|--------------|-----|
| 502 on EB | Logs: missing `JWT_SECRET`, DB host wrong, app crash |
| DB connection error | Same VPC, SG 3306 from EB, `DB_SSL=true` |
| `"sns":"off"` | `SNS_TOPIC_ARN` not set |
| Invite works, no warning mail | Person did not click Amazon confirm |
| Auth broken after redeploy | `JWT_SECRET` changed |
| Google button missing | `GOOGLE_CLIENT_ID` + allowed origin = your EB URL |

---

## F. You do **not** need

- A hand-made EC2 instance  
- Lambda, API Gateway, or SES for this submission  
- SNS before the site is live  

Task #2 (same AWS account, same week if you want): `docs/TASK2.md` — `bash scripts/deploy-task2.sh` then paste the outputs into EB.
