# Decisions

One row per decision. `Settled` means final — do not re-propose. `Open` needs a decision. `Deferred` is valid but not built yet.

| ID | Status | Decision | Notes |
|---|---|---|---|
| D-001 | Settled | Single repo: `brain/` and `docs/` at root, all code in `application/backend` and `application/frontend` | No shared package, no `infra/` |
| D-002 | Settled | Phase 1 stack: Next.js + NestJS + PostgreSQL via Prisma, `npm`, locally installed database | Architecture §1 |
| D-003 | Settled | REST under `/api/v1` with the unified envelope and machine-readable `ErrorCode`s | ProjectStructure §3 |
| D-004 | Settled | Availability updates by client polling (`refetchInterval`); WebSocket later behind one hook | ProjectStructure §4.1 |
| D-005 | Settled | Phase 1 excludes Docker, Nginx, Redis, BullMQ/worker, SSE, PostGIS, and automated tests | Architecture §7 |
| D-006 | Settled | Expired holds are filtered by `hold_expires_at` until the `FR-RS-10` scheduler exists | Architecture §4 |
| D-007 | Settled | No online payment or deposit; booking is paid at the hospital | SRS open issue 1 |
| D-008 | Settled | Public sees bed counts and status levels | SRS open issue 6 |
| D-009 | Open | Whether hospitals may disable queuing, and automatic promotion of the top queued request | SRS open issue 3 |
| D-010 | Open | Backup approach against RPO 15 min / RTO 1 h | NFR-REL-02 |
| D-011 | Open | Hosting provider, VM layout, scaling, and SMS/email/mapping/object-storage providers | SRS open issue 8 |
| D-012 | Open | Legal review of health data rules, dispute resolution, final sizing and uptime target | SRS open issues 7, 10, 11 |
| D-013 | Settled | OTP delivery is deferred; outside production the code is logged and returned as `devCode`. Production sends through the notification module later. | Architecture §7 |
| D-014 | Settled | Login lockout is in-process memory (5 failures / 15 min) until Redis is allowed; OTP send throttling is persisted in PostgreSQL (3 / 15 min per target). | No Redis in Phase 1 |
| D-015 | Settled | Platform admin UI is a dedicated `(admin)` route group with its own shell at `/[locale]/admin`; account-suspension reasons are recorded in `audit_logs` only (no user column), and platform-admin accounts cannot be suspended. | TASK-014 |
| D-016 | Settled | Platform admins create hospitals already `VERIFIED` (review metadata set) with a required owner account and optional care units in one transaction. An eligible existing owner account (`PUBLIC`/`HOSPITAL_STAFF`/`HOSPITAL_ADMIN`, no active membership) is promoted; otherwise a `HOSPITAL_ADMIN` user is created and a `REGISTER` OTP issued. | TASK-015 |
| D-017 | Settled | Platform admins edit hospital profile fields through a dedicated `PATCH /admin/hospitals/:id` that applies changes authoritatively (never sets `profileReviewRequired`) and reuses the hospital profile editor with the review notice hidden. Care units are managed separately by the hospital admin. | TASK-016 |
