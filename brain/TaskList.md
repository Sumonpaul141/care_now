# Project Task List & Future Scope

**Project:** Critical Care Unit (ICU / CCU / NICU / PICU) Reservation System (`care_now`)  
**Last Updated:** 2026-12-02  
**Status Legend:** `[ ]` Pending · `[/]` In Progress · `[x]` Done · `[!]` Blocked / Needs Decision

> **Maintenance Rule:** Whenever a task is started or completed, update its status here and update [Progress.md](./Progress.md). Whenever a new task, bug, technical debt, or future scope item is discovered, add it immediately to the appropriate phase or **Section 6 (Future Scope & Backlog)**.

---

## Phase 0 — Foundation, Infrastructure & Core Patterns

- [ ] **TASK-001** — Project Docker & Infra Setup
  - Create `project/docker-compose.yml`, `project/docker-compose.dev.yml`, `project/docker-compose.prod.yml`, `project/.env.example`, `project/infra/postgres/init-postgis.sql`, and `project/infra/nginx/` (rate limiting, TLS headers, `proxy_buffering off` for SSE).
  - *Ref:* `Architecture.md` §1, §5, §6; `ProjectStructure.md` §1.
- [ ] **TASK-002** — NestJS Backend Scaffold & Dual Entrypoints
  - Initialize `project/backend/` NestJS TypeScript project with `src/main.ts` (API `/api/v1`, Helmet, CORS, Swagger/OpenAPI) and `src/worker.ts` (BullMQ worker context), `app.module.ts`, and `worker.module.ts`.
  - *Ref:* `Architecture.md` §3; `ProjectStructure.md` §2.1–2.2.
- [ ] **TASK-003** — Backend `common/` Global Response, Error & Validation Layer
  - Implement `ApiSuccessResponseDto`, `ApiErrorResponseDto`, `PaginationQueryDto`, `PaginationMetaDto`, `ErrorCode` enum, `AppException`, `ResponseTransformInterceptor`, `GlobalExceptionFilter`, `GlobalValidationPipe`, `RequestIdMiddleware`, `LocaleMiddleware`, and `@SkipEnvelope()`.
  - *Ref:* `ProjectStructure.md` §2.2, §3; `care_now_srs.md` §6.2.
- [ ] **TASK-004** — Backend `shared/` Database, Prisma Schema & PostGIS Helpers
  - Author `project/backend/prisma/schema.prisma` covering `DR-01`..`DR-08` (users, otp_verifications, refresh_tokens, doctor_profiles, hospitals, hospital_staff, care_units, facilities, care_unit_facilities, care_unit_availability_log, patients, reservations, reservation_events, notifications, audit_logs, system_config, misuse_reports), `PrismaService`, `TransactionService` (row locking support), `PostgisHelper`, and `prisma/seed.ts`.
  - *Ref:* `care_now_srs.md` §8; `ProjectStructure.md` §2.2.
- [ ] **TASK-005** — Backend `shared/` Redis, BullMQ, Storage, SMS, Email, SSE & Audit Services
  - Implement `RedisModule`, `QueueModule` (`RESERVATION_JOBS`, `NOTIFICATION_JOBS`, `AVAILABILITY_JOBS`), `StorageModule` (`LocalStorageAdapter` + `StoragePort` interface), `SmsGatewayService`, `EmailService`, `SseService`, `SystemConfigService`, and append-only `AuditLogService`.
  - *Ref:* `Architecture.md` §1, §3; `care_now_srs.md` §4.11, §6.3; `ProjectStructure.md` §2.2.
- [ ] **TASK-006** — Backend Auth Guards & Security Utilities
  - Implement deny-by-default `JwtAuthGuard`, `RolesGuard`, `VerifiedContactGuard`, `HospitalTenantGuard`, `crypto.util.ts` (Argon2id/bcrypt password hashing, SHA-256 OTP/token hashing, field-level encryption for sensitive patient fields per `NFR-SEC-04`), `phone.util.ts` (`+880`), and `date.util.ts` (`UTC` / `Asia/Dhaka`).
  - *Ref:* `care_now_srs.md` §4.1, §7.3; `ProjectStructure.md` §2.2.
- [ ] **TASK-007** — Next.js Frontend Scaffold & Tailwind / shadcn/ui Setup
  - Initialize `project/frontend/` Next.js (App Router, TypeScript) with Tailwind CSS, `shadcn/ui`, `[locale]` (`en`/`bn`) routing middleware, `en.json` / `bn.json` dictionaries, and role-based route groups.
  - *Ref:* `care_now_srs.md` §3.1, §7.5; `ProjectStructure.md` §4.
- [ ] **TASK-008** — Frontend Global API Client, Auth Refresh & TanStack Query Error/Success Handling
  - Implement `src/common/api/api-client.ts` (Bearer token injection, `Accept-Language`, single-flight JWT refresh rotation on `401`, unified envelope unwrapping), `ApiError`, `query-client.ts` (`QueryCache`/`MutationCache` global error toast & auth redirect), `mapValidationErrorsToForm`, and `AppProviders`.
  - *Ref:* `ProjectStructure.md` §3, §4.1.
- [ ] **TASK-009** — Frontend `shared/` Layout, Emergency Notice & Reusable Feedback Components
  - Build `Navbar`, `DashboardSidebar`, mandatory `EmergencyBanner` (`BR-14` / `FR-SR-09`), `LocaleSwitcher`, `RoleGuard`, `StatusBadge`, `OutdatedBadge`, `CountdownTimer`, `useSse`, `useGeolocation`, and loading/empty/error states (`EIR-UI-06`).
  - *Ref:* `care_now_srs.md` §6.1, §7.5; `ProjectStructure.md` §4.2.
- [x] **TASK-031** — OpenCode Agent & Model Configuration
  - Configure `pm` as the default primary agent, sync specialist subagent prompts to `project/` paths, and assign OpenCode Go models by agent role.
  - *Ref:* `AGENTS.md`; `brain/ProjectStructure.md`; `brain/Progress.md`.

---

## Phase 1 — MVP: Auth, Hospitals, Care Units, Availability & Public Search

- [ ] **TASK-010** — Backend `auth` Module
  - Implement registration (`+880`/email), 6-digit OTP request/verify (5 min TTL, max 5 attempts, 3 sends/15 min, hashed storage), password/OTP login, refresh token rotation, account lock/throttling, password reset via OTP, and profile view/update with re-verification on contact change.
  - *Ref:* `FR-AUTH-01`..`07`, `NFR-SEC-02`, `NFR-SEC-03`.
- [ ] **TASK-011** — Frontend `auth` Feature & Screens
  - Build login, register, OTP verification, forgot-password, and profile pages with Zod validation and global API error/validation binding.
  - *Ref:* `EIR-UI-01`, `EIR-UI-02`.
- [ ] **TASK-012** — Backend `hospital` Module
  - Implement hospital registration with verification documents, profile view/edit (flagging sensitive edits for admin review), and hospital staff account CRUD (admin/coordinator, phone verification, activate/deactivate).
  - *Ref:* `FR-HOS-01`..`05`.
- [ ] **TASK-013** — Frontend `hospital` Onboarding, Profile & Staff Screens
  - Build hospital onboarding form, profile editor, and staff management table under `(hospital)` route group.
  - *Ref:* `EIR-UI-04`.
- [ ] **TASK-014** — Backend `care-unit` & `facility` Module
  - Implement care unit CRUD (`ICU`, `CCU`, `NICU`, `PICU`), unique unit name per hospital, `available <= total` & active-holds constraints, facility attachment with optional quantity, unit deactivation guard (blocked if held/confirmed reservations exist), quick availability update (`available_beds`, status auto-suggestion, `care_unit_availability_log`), SSE availability stream, and `StaleAvailabilityProcessor` (6h threshold reminders).
  - *Ref:* `FR-CU-01`..`05`, `FR-AV-01`..`08`.
- [ ] **TASK-015** — Frontend `care-unit` & Quick Availability Board
  - Build hospital quick availability board (`<= 3` taps, bulk unit updates on one screen) and care unit / facility management UI.
  - *Ref:* `FR-AV-01`, `FR-AV-06`, `EIR-UI-04`.
- [ ] **TASK-016** — Backend `search` Module (PostGIS + Effective Availability)
  - Implement guest-accessible search (`GET /care-units`, `GET /care-units/{id}`, `GET /facilities`) with PostGIS distance calculation, filters (unit type, city/area, radius, facilities all-of/any-of, availability, price range, hospital type, text search, include-full toggle), sorting (default distance then availability), pagination (`20`/page), excluding unverified/suspended hospitals and inactive units, and stale >6h flag.
  - *Ref:* `FR-SR-01`..`12`, `NFR-PERF-01`.
- [ ] **TASK-017** — Frontend `search` Feature & Public Pages
  - Build home quick-search page, search results page with filters/sorting/outdated badges/live SSE updates, optional map view (`FR-SR-11`), and unit detail page with emergency call button.
  - *Ref:* `EIR-UI-01`, `FR-SR-04`, `FR-SR-08`..`12`.

---

## Phase 2 — Reservations, Concurrency Holds, Hospital Inbox & Notifications

- [ ] **TASK-018** — Backend `reservation` Core & Concurrency Lock
  - Implement `POST /reservations` inside `TransactionService` with `SELECT ... FOR UPDATE` on care unit row, duplicate patient+unit check (`FR-RS-05`), max 3 active requests/user check (`FR-RS-06`), effective availability recomputation, 15-min hold (`HELD`) or queue (`REQUESTED`), reference code generation, `ReservationEvent` recording, and SSE push.
  - *Ref:* `FR-RS-01`..`09`, `SRS §5.1, §5.3, §5.5`.
- [ ] **TASK-019** — Backend `reservation` Hospital Inbox & State Machine
  - Implement hospital inbox (`GET /hospital/reservations` ordered by `priority_score DESC, created_at ASC`, filtered by unit/status/urgency), request detail (with audit log of patient data view per `FR-AD-03`), `confirm` (extend hold to 60 min), `reject` (mandatory reason + release hold), `admit` (release hold), `no-show`, and `cancel`, strictly scoped by `HospitalTenantGuard`.
  - *Ref:* `FR-RH-01`..`08`, `SRS §5.3`.
- [ ] **TASK-020** — Backend BullMQ Background Workers (`HoldExpiryProcessor`, `ResponseEscalationProcessor`, `PriorityRefreshProcessor`)
  - Implement idempotent `<= 1 min` hold-expiry job (expire `HELD`/`CONFIRMED` holds, promote next queued request by priority if enabled, notify requester), `5 min` waiting-time priority score refresh (`FR-PR-05`), and `10 min` (critical) / `30 min` (other) response-window escalation alerts (`FR-RH-07`).
  - *Ref:* `FR-RS-10`, `FR-PR-05`, `FR-RH-07`, `NFR-REL-04`.
- [ ] **TASK-021** — Backend `notification` Module
  - Implement EN/BN notification templates (`FR-NT-05`), SMS/email/in-app dispatch, BullMQ `NotificationDeliveryProcessor` with up to 3 retries + SMS-to-email/in-app fallback (`NFR-REL-05`), critical request immediate staff alerts (`FR-RH-06`), 5-min pre-expiry warning (`FR-NT-01`), and `GET /notifications` / `PATCH /notifications/{id}/read`.
  - *Ref:* `FR-NT-01`..`06`, `NFR-REL-05`.
- [ ] **TASK-022** — Frontend `reservation` & `notification` Features
  - Build reservation request form (public + doctor clinical fields), My Reservations list, reservation detail with timeline & live hold countdown, Hospital Request Inbox & Detail actions (confirm/reject/admit/no-show), and in-app notification bell/list.
  - *Ref:* `EIR-UI-02`, `EIR-UI-04`.

---

## Phase 3 — Doctor Priority System & Platform Administration

- [ ] **TASK-023** — Backend `doctor` Module & Priority Scoring Engine
  - Implement doctor application (`POST /doctors/apply` with unique BMDC license & proof file upload <=5MB PDF/JPG/PNG), unverified-vs-verified treatment (`FR-DOC-03`), revocation handling (`FR-DOC-05`), saved patients list (`FR-RS-12`), and configurable `PriorityScoringService` (`+40` verified doctor, `+50/+25/0` urgency, `+1/5min` up to `+10` wait time) storing score breakdown on each reservation.
  - *Ref:* `FR-DOC-01`..`05`, `FR-PR-01`..`05`, `SRS §5.2`.
- [ ] **TASK-024** — Frontend `doctor` Feature & Screens
  - Build doctor application form, doctor reservations dashboard (filterable by status), and saved patients selector.
  - *Ref:* `EIR-UI-03`, `FR-RS-11`, `FR-RS-12`.
- [ ] **TASK-025** — Backend `admin` Module (Verifications, Moderation, Catalog, Config, Reports, Audit)
  - Implement pending hospital/doctor verification queues (`approve`/`reject` with mandatory reason), user/doctor/hospital suspension/reactivation, master facility catalog CRUD (`FR-CU-05`), `system_config` management with audit logging (`FR-AD-06`), misuse report review, reports + CSV export (`FR-AD-04`), and append-only audit log query endpoints.
  - *Ref:* `FR-AD-01`..`06`.
- [ ] **TASK-026** — Frontend `admin` Feature & Screens
  - Build verification queues, moderation & misuse review pages, master facility catalog manager, system parameters config form, analytics reports + CSV export, and audit log viewer.
  - *Ref:* `EIR-UI-05`.

---

## Phase 4 — Localization, Security Hardening, Testing & Deployment Readiness

- [ ] **TASK-027** — Full English & Bengali (`en`/`bn`) Localization Audit
  - Complete EN/BN UI translations, localized notification templates, `Asia/Dhaka` timezone formatting, and BDT currency formatting across all screens and emails/SMS.
  - *Ref:* `NFR-LOC-01`, `FR-SR-12`, `FR-NT-05`.
- [ ] **TASK-028** — Security, CAPTCHA, File Scanning & Rate-Limiting Hardening
  - Integrate CAPTCHA verification on OTP and reservation endpoints (`NFR-SEC-06`), upload mime/magic-byte/size validation & malware scanning hook (`NFR-SEC-08`), security headers, and OWASP checks (`NFR-SEC-05`).
  - *Ref:* `Architecture.md` §6; `care_now_srs.md` §7.3.
- [ ] **TASK-029** — Automated Test Suite (>= 70% Business Logic Coverage)
  - Write unit tests (services, mappers, priority scoring, state transitions), integration tests (PostGIS search, `SELECT FOR UPDATE` concurrency last-bed race test), and E2E tests (hospital data isolation `NFR-SEC-07`, SRS Section 10 acceptance criteria 1–6).
  - *Ref:* `NFR-MNT-01`, `NFR-SEC-07`, `care_now_srs.md` §10.
- [ ] **TASK-030** — Performance, Accessibility (WCAG 2.1 AA) & CI/CD Setup
  - Verify initial public page bundle `< 500 KB` (`NFR-PERF-04`), search p95 `< 2s`, WCAG 2.1 AA checks (`NFR-USE-01`), structured logs/healthchecks (`NFR-OBS-01`), and CI test/build pipeline (`NFR-MNT-02`).
  - *Ref:* `care_now_srs.md` §7.1, §7.5.

---

## 6. Future Scope & Backlog (Post-MVP / Undecided Items)

> Add newly discovered requirements, architectural follow-ups, or post-v1 ideas here so nothing gets lost.

- [ ] **FUTURE-001** — **Mobile App (Flutter or React Native):** Consume `/api/v1` REST API + add mobile push notifications (`FR-NT-03`, `care_now_brs.md` §11 Phase 4, `care_now_srs.md` §3.1).
- [ ] **FUTURE-002** — **S3-Compatible Object Storage Migration:** Switch `StoragePort` from `LocalStorageAdapter` to `S3StorageAdapter` once local Bangladesh S3 provider is chosen (`Architecture.md` §1, §7).
- [ ] **FUTURE-003** — **External Provider Integrations:** Finalize and integrate production local SMS gateway, email provider, and mapping/geocoding service (`Architecture.md` §7, `care_now_srs.md` §11 Open Issue 8).
- [ ] **FUTURE-004** — **Medical Council Registry (BMDC) Automated Verification:** Connect `EIR-SW-05` to automate doctor license validation (`care_now_srs.md` §6.3, §11 Open Issue 4).
- [ ] **FUTURE-005** — **Hospital Information Systems (HIS) Integration:** Real-time automatic bed availability sync via `EIR-SW-06` (`care_now_brs.md` §1.2, `care_now_srs.md` §6.3).
- [ ] **FUTURE-006** — **Inter-Hospital Patient Transfer Workflow:** Support transfers between hospitals when a unit is full (`care_now_brs.md` §12 Q7, `care_now_srs.md` §11 Open Issue 9).
- [ ] **FUTURE-007** — **Data Retention & Anonymization Jobs:** Automated purge/anonymization worker for patient data, audit logs, and availability history per finalized retention policy (`NFR-PRIV-04`, `DR-07`).
- [ ] **FUTURE-008** — **Backup, Streaming Replica & DR Setup:** Automated off-server daily backups + WAL archiving (`RPO <= 15m`, `RTO <= 1h`) and VM topology (`Architecture.md` §6, `NFR-REL-02`, `NFR-REL-03`).
