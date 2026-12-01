# Architecture

**Project:** Critical Care Unit (ICU / CCU / NICU / PICU) Reservation System
**Version:** 0.1 (Draft)
**Related documents:** BRS v0.1, SRS v0.1

This document records the architecture decisions confirmed so far. Items still undecided are marked **Decision pending** (see section 6).

---

## 1. Confirmed Decisions

| Area | Decision |
|---|---|
| Release order | Web first, mobile app later |
| Architecture style | Modular monolith plus a separate worker process |
| Frontend | Next.js with server rendering |
| Backend | NestJS (Node.js, TypeScript) |
| Database | PostgreSQL with PostGIS |
| Data access | Prisma, with raw SQL for PostGIS queries and row locking |
| Search | PostgreSQL and PostGIS only |
| Real-time updates | Server-Sent Events (SSE) |
| Background jobs | BullMQ on Redis |
| Authentication | JWT access and refresh tokens |
| Document storage | Simple storage at first; S3-compatible storage to be selected later |
| Hosting | Local Bangladesh hosting provider |
| Deployment | Docker Compose on virtual machines |
| Deployment process | Manual for now |
| Network edge | Nginx with rate limiting |
| Monitoring | Basic server logs and uptime checks |
| Environments | Development, staging, production |
| Diagrams | Mermaid, embedded in markdown |

---

## 2. System Context

Four user groups use the system. It sends messages through an SMS gateway and an email service, and uses a mapping service for locations. Providers for these are not yet chosen.

```mermaid
flowchart LR
    pub["Public user"]
    doc["Doctor"]
    staff["Hospital staff"]
    admin["Platform admin"]
    sys["Care Unit Reservation System"]
    sms["SMS gateway"]
    mail["Email service"]
    maps["Mapping service"]

    pub --> sys
    doc --> sys
    staff --> sys
    admin --> sys
    sys --> sms
    sys --> mail
    sys --> maps
```

---

## 3. Components

The API is a single NestJS application split into modules. A separate worker process runs scheduled and queued jobs from the same codebase. SSE pushes availability changes from the API to browsers.

```mermaid
flowchart TB
    users["Browsers: public users, doctors, hospital staff, admins"]
    nginx["Nginx: reverse proxy and rate limiting"]

    subgraph app["Application containers"]
        web["Next.js web frontend, server rendered"]
        subgraph api["NestJS API: modular monolith"]
            auth["Auth"]
            hospital["Hospital and care units"]
            search["Search"]
            reservation["Reservation"]
            notification["Notification"]
            adminmod["Admin"]
        end
        worker["Worker process: BullMQ jobs"]
    end

    db[("PostgreSQL with PostGIS")]
    redis[("Redis: BullMQ queues")]
    files[("Document storage")]
    ext["SMS, email and mapping services"]

    users --> nginx
    nginx --> web
    nginx --> api
    web --> api
    api --> db
    api --> redis
    api --> files
    worker --> redis
    worker --> db
    worker --> ext
    api -.-> |"SSE availability updates"| users
```

| Component | Responsibility |
|---|---|
| Next.js web | Server-rendered pages for search, reservation, hospital and admin screens |
| NestJS API | REST API (`/api/v1`) with modules for auth, hospitals and care units, search, reservation, notification and admin |
| Worker | Runs background jobs such as hold expiry, stale-data reminders, escalations and notification delivery |
| PostgreSQL with PostGIS | System of record and geospatial search |
| Redis | Queues for BullMQ jobs |
| Document storage | Hospital and doctor verification documents |

---

## 4. Reservation Hold Flow

Creating a hold locks the care unit row inside one database transaction so that two simultaneous requests cannot take the last bed (SRS section 5.5).

```mermaid
sequenceDiagram
    autonumber
    actor R as Requester
    participant W as Next.js web
    participant A as API Reservation module
    participant D as PostgreSQL
    participant Q as Redis BullMQ
    participant K as Worker
    actor H as Hospital staff

    R->>W: Submit reservation request
    W->>A: POST /api/v1/reservations
    A->>D: BEGIN and lock care unit row with SELECT FOR UPDATE
    A->>D: Check duplicate active request and compute effective availability
    alt Bed effectively available
        A->>D: Insert reservation as held with hold_expires_at
    else No bed and queuing allowed
        A->>D: Insert reservation as requested
    end
    A->>D: COMMIT
    A->>Q: Enqueue hold-expiry and notification jobs
    A-->>W: Reference code and status
    W-->>R: Show status and hold countdown
    A-->>W: Push updated availability over SSE
    K->>Q: Take notification job
    K-->>H: Alert hospital staff, critical urgency immediately

    H->>A: Confirm or reject request
    alt Confirmed
        A->>D: Set status confirmed and extend hold
    else Rejected
        A->>D: Set status rejected and release hold
    end
    A->>Q: Enqueue notification to requester

    opt No hospital decision before the hold expires
        K->>D: Mark reservation expired and release the bed
        K->>Q: Enqueue notification to requester
    end
```

---

## 5. Deployment and Environments

All services run as containers under Docker Compose on virtual machines at a local Bangladesh hosting provider. The number and layout of VMs is not yet decided.

```mermaid
flowchart TB
    internet(("Internet"))

    subgraph host["Local Bangladesh hosting provider: VM(s) running Docker Compose"]
        nginx["Nginx"]
        web["Next.js web"]
        api["NestJS API"]
        worker["Worker"]
        redis[("Redis")]
        db[("PostgreSQL with PostGIS")]
        files[("Document storage")]
    end

    internet --> nginx
    nginx --> web
    nginx --> api
    web --> api
    api --> db
    api --> redis
    api --> files
    worker --> redis
    worker --> db
```

### Environments

| Environment | Purpose |
|---|---|
| Development | Local development and testing |
| Staging | Pre-release testing |
| Production | Live system |

Deployment to each environment is manual for now. Monitoring consists of basic server logs and uptime checks.

---

## 6. Security, Backup and Scaling

### Security measures (confirmed)

- TLS for all traffic.
- Passwords and OTPs stored only as hashes.
- Rate limiting at the Nginx edge.
- CAPTCHA on OTP and reservation endpoints.

### Backup

**Decision pending.** The SRS target to design against is NFR-REL-02 (RPO 15 minutes, RTO 1 hour).

### Scaling

**Decision pending.** The SRS sizing assumptions are in NFR-SCL-01 and are themselves still to be confirmed.

---

## 7. Open Decisions

| Item | Status |
|---|---|
| Backup approach | Decision pending |
| Scaling approach | Decision pending |
| Document storage: which S3-compatible service and when to move | To be selected later |
| SMS provider, mapping service and hosting provider | Decide later (SRS open issue 8) |
| Number and layout of VMs | Not yet decided |
