# Workload Matrix – Flood Guardians

**Module:** CT071-3-3-DDAC  
**Project:** Flood Guardians – Nepal Flood Early Warning System

| Member | Role ownership | Unique features (must demo alone) | Primary code areas | Supporting work |
|--------|----------------|-----------------------------------|--------------------|-----------------|
| **Sujit Waiba** | Authority Admin | 1. Create & publish early warnings<br>2. Admin dashboard | `alerts` routes/controllers, dashboard, admin alerts + dashboard + users pages | Lead AWS EB deploy (optional co-lead) |
| **Sulav Maharjan** | Public User | 1. User registration & login<br>2. View active alerts + profile | `auth` routes/controllers, profile, public register/login/alerts/profile | JWT config on EB |
| **Saroj** | Authority Admin | 1. Manage evacuation centres<br>2. Manage preparedness guides | `centres` + `guides` APIs and public/admin pages | RDS schema/seed assistance |

## Shared (collaborative)

- Project scaffold, DB schema design, shared CSS/navbar, integration testing, README

## Video checklist

Each member records on the **live AWS URL** (or local if allowed) showing:

1. Own role login path  
2. Both unique features end-to-end  
3. 20–30s architecture mention (EB + RDS)
