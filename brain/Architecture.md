# Architecture

**Project:** Critical Care Unit (ICU / CCU / NICU / PICU) Reservation System (`care_now`)
**Version:** 0.2 — Phase 1
**Related:** [ProjectStructure.md](./ProjectStructure.md) · `docs/CareNowBRS.md` · `docs/CareNowSRS.md`

Phase 1 keeps the runtime minimal: two apps and one database. Everything not needed for the first working flow is listed in [§7](#7-deferred--open-decisions) and is **not** built yet.

---

## 1. Stack (Phase 1)

| Area | Decision |
|---|---|
| Frontend | Next.js (App Router), TypeScript, Tailwind CSS, shadcn/ui, TanStack Query |
| Backend | NestJS, TypeScript, single entrypoint |
| Database | PostgreSQL, accessed with Prisma |
| API | REST under `/api/v1` with a unified JSON envelope |
| Availability updates | Client polling from TanStack Query (`refetchInterval`) |
| Auth | JWT access + refresh tokens |
| Local development | Locally installed PostgreSQL, `npm` |

---

## 2. System Context

```mermaid
flowchart LR
    pub["Public user"]
    doc["Doctor"]
    staff["Hospital staff"]
    admin["Platform admin"]
    sys["Care Unit Reservation System"]

    pub --> sys
    doc --> sys
    staff --> sys
    admin --> sys
```

---

## 3. Components

```mermaid
flowchart TB
    users["Browsers: public users, doctors, hospital staff, admins"]
    web["Next.js web<br/>App Router, [locale] en/bn"]
    api["NestJS API<br/>/api/v1"]
    db[("PostgreSQL<br/>Prisma")]
    files[("Local file storage")]

    users --> web
    web -->|"REST + polling"| api
    api --> db
    api --> files
```

---

## 4. Reservation Hold Flow

Creating a hold locks the care unit row inside one transaction so two simultaneous requests cannot take the last bed (SRS §5.5).

```mermaid
sequenceDiagram
    autonumber
    actor R as Requester
    participant W as Next.js web
    participant A as NestJS API
    participant D as PostgreSQL

    R->>W: Submit reservation request
    W->>A: POST /api/v1/reservations
    A->>D: BEGIN, SELECT ... FOR UPDATE on care unit
    A->>D: Check duplicate request, compute effective availability
    alt Bed available
        A->>D: Insert reservation as HELD with hold_expires_at
    else No bed and queuing allowed
        A->>D: Insert reservation as REQUESTED
    end
    A->>D: COMMIT
    A-->>W: Reference code and status
    W-->>R: Status page with hold countdown

    loop While waiting
        W->>A: GET /api/v1/reservations/:id (polled)
        A-->>W: Current status
    end

    actor H as Hospital staff
    H->>A: Confirm or reject request
    alt Confirmed
        A->>D: Status CONFIRMED, extend hold
    else Rejected
        A->>D: Status REJECTED, release bed
    end
```

Until the `FR-RS-10` scheduler exists (§7), expired holds are excluded from `active_holds` by `hold_expires_at` rather than being written to `EXPIRED` in the background.

---

## 5. Data and Concurrency

- **Schema:** Prisma schema derived from SRS §8 (`DR-01`..`DR-08`).
- **Last bed:** `SELECT ... FOR UPDATE` on the care unit row, then recompute `effective_available = max(available_beds - active_holds, 0)` inside the same transaction.
- **Time:** timestamps stored in UTC, displayed in `Asia/Dhaka`.

---

## 6. Security and Operations

- TLS required in any deployed environment.
- Passwords and OTPs stored only as hashes.
- JWT access token short-lived; refresh token rotated and revocable.
- CAPTCHA on OTP and reservation endpoints.
- Structured request logs from the NestJS logger; uptime checks arrive with deployment.
- Rate limiting is added with the deployment edge (§7).

---

## 7. Deferred & Open Decisions

Deliberately out of Phase 1. Do not add these without a task and an explicit decision.

| Item | Revisit when |
|---|---|
| Docker / Docker Compose | A deploy target exists |
| Nginx / reverse proxy and rate limiting | A deploy target exists |
| Redis | Caching or queues become necessary |
| BullMQ worker, scheduled jobs (incl. `FR-RS-10` hold expiry) | Expiry, reminders, or escalations must run without a request |
| SSE / WebSocket | Polling is no longer good enough |
| PostGIS | Distance and map search are built |
| Automated tests (unit, integration, e2e) | The first feature is stable; no test files or test config until then |
| SMS, email, mapping providers | Notification work starts (SRS open issue 8) |
| S3-compatible storage | Local disk is insufficient |
| Staging and production environments | Before release |
| Hosting provider, VM layout | Before staging exists |
| Backup and scaling approach | Before production exists |

Requirements-level open questions stay in the SRS: legal review, sizing, and uptime targets (open issues 7, 10, 11), dispute resolution (open issue 10).
