# SILVER CARE CIRCLE — Product Blueprint & Extended Operations Spec

**Version**: 1.0 + Extended Commercial Operations  
**Initial Launch Market**: Vellore, Tamil Nadu (Pilot)  
**Customer Interface**: WhatsApp Business Platform (No customer app required in MVP)  
**Caregiver Interface**: Mobile-first app/PWA for assignments, messaging, GPS check-in/out & checklists  
**Operations Interface**: Restricted role-based web command dashboard

---

## 1. Roles & Access Control Model

| Role Code | Role Name | Operational Scope |
|---|---|---|
| `CLM` | Cluster Manager (Cluster Head) | Multi-hub oversight, partner tie-ups, >3 low-star escalations & RCA sign-off |
| `TC` | Tower Controller | Real-time booking/SLA command, check-in exceptions, low-star (<3) review alerts |
| `CRD` | Care Coordinator | Trip-hazard/fall safety audits & recommendations, on-call support, add-on coordination (x1 Basic / x2 Premium) |
| `CG` | Caregiver | Dedicated primary + 1 backup mapped per user (max 50 users/caregiver), pill/sugar/BP visits, GPS check-in/out |
| `DOC` | General Medicine Doctor | Same-doctor continuity + emergency backup doctor failover, clinical reviews & user connect |
| `BIL` | Billing Executive | Payment links, timeline triggers, non-payment lock alerts, calendar-month pass & refunds |
| `QE` | Quality Executive | Checklists, accuracy audits, abnormality flags, star ratings & Root Cause Analysis (RCA) |
| `MIS` | MIS Executive | Variance & anomaly checks, fulfilment rate, cancellations, response time & repeat booking KPIs |
| `ACC` | Accountant | Payables, receivables, % external partner revenue splits, weekly/monthly settlements & reconciliations |

---

## 2. Subscription, Pass, Non-Payment & Add-On Rules

- **Basic Care**: 1x monthly caregiver visit (pill timing, sugar test, vitals), initial coordinator fall audit, basic lab coordination, on-call coordinator for ambulance/doctor/hospitalisation/pharmacy.
- **Premium Care**: Frequency x2 caregiver & coordinator visits, General Medicine doctor continuity (+ emergency backup), AI report analytics & abnormality escalation.
- **Discounts**: Half-Yearly (6-month) ~50% discount; 2-Person / Couple service 35% discount (30–40% band).
- **Calendar-Month Pass**: Allowed once per calendar month (`YYYY-MM`); cannot pass twice in the same calendar month. Pauses automatic payment triggers on 3-month / 6-month plans.
- **Non-Payment Lock**: Blocks all service access & further bookings immediately; notifies `BIL` (Billing Executive) with payment link.
- **IoT Safety Add-on**: Monthly rental or upfront purchase with a **6-month minimum retention period** and service-end tracking.
- **Service Disclaimers**: Every service booking displays explicit price, duration, and clinical/emergency boundary disclaimers before confirmation.
