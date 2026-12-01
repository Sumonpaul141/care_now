# AGENT.md — Project Brain & Engineering Guide

**Project:** `care_now` — Critical Care Unit (ICU / CCU / NICU / PICU) Reservation System  
**Brain Directory:** `brain/`

This file tells any AI agent or developer how to navigate, read, and maintain the project knowledge base in `brain/`, and lists the non-negotiable engineering rules for this codebase.

---

## 1. Brain File Map: What to Read & When to Write

| File | Purpose | When to READ | When to WRITE / UPDATE |
|---|---|---|---|
| `brain/Progress.md` | **Current State** of the project, active work, confirmed/pending decisions, and progress log. | **First thing at the start of every session/task** to understand what exists and what is next. | **After every completed task, milestone, or blocker change.** Update Current State, Active Work, Pending Decisions, and append a row to Progress Log. |
| `brain/TaskList.md` | Master phased task list (`TASK-001`..) and **Future Scope & Backlog** (`FUTURE-001`..). | **Before starting work** to pick the next task and check dependencies/references. | **Whenever a task starts (`[/]`), finishes (`[x]`), or is blocked (`[!]`).** **Always add new tasks or future scope items** immediately whenever new requirements, bugs, refactors, or post-MVP ideas are discovered. |
| `brain/ProjectStructure.md` | Exact repo layout, NestJS `Controller -> Service -> Repository` + DTO/Model/Mapper rules, Next.js App Router structure, and unified API response/error envelope. | **Before creating, moving, or editing any file** in `project/backend/`, `project/frontend/`, or `project/infra/`. | **Only when folder conventions, module boundaries, or the global API response/error contract change.** |
| `brain/Architecture.md` | Confirmed tech stack, system components, reservation hold sequence flow, deployment topology, and open architecture decisions. | **Before touching infrastructure, DB/Prisma, BullMQ worker, SSE, auth tokens, storage, or Nginx.** | **When an open architecture decision (Section 6 or 7) is resolved** or a system component changes. |
| `brain/care_now_srs.md` | Detailed Functional (`FR-*`), Non-Functional (`NFR-*`), Data (`DR-*`), and External Interface (`EIR-*`) requirements, priority scoring, and reservation state machine. | **Before implementing or modifying any feature, endpoint, DB schema, validation, or business rule.** | **When requirements change or an Open Issue (Section 11) is finalized.** |
| `brain/care_now_brs.md` | High-level Business Context, Business Rules (`BR-1`..`BR-14`), and Release Plan. | **When clarifying business intent, user classes, or MVP vs. future release scope.** | **Only when business scope or business rules change.** |

---

## 2. Standard Agent Workflow

### Step 1: Start of Task
1. Read `brain/Progress.md` and `brain/TaskList.md`.
2. Read `brain/ProjectStructure.md` before writing or organizing code.
3. Read the relevant sections of `brain/care_now_srs.md` and `brain/Architecture.md` for the feature you are implementing.
4. Mark the chosen task as `[/]` (In Progress) in `brain/TaskList.md` and update `Active Work` in `brain/Progress.md` if starting a major piece of work.

### Step 2: During Implementation
- Follow all architectural boundaries in Section 3 below.
- If you uncover a missing requirement, edge case, follow-up refactor, or future enhancement:
  - Add a new `TASK-*` item (if in current scope) or `FUTURE-*` item (if deferred/out-of-scope) to `brain/TaskList.md` right away.
- Do not silently invent answers to pending decisions listed in `brain/Progress.md` or `brain/care_now_srs.md` §11 — check or document them clearly.

### Step 3: End of Task
1. Run relevant tests/linters/builds and verify the implementation against the SRS acceptance criteria.
2. Mark completed tasks `[x]` in `brain/TaskList.md`.
3. Update `brain/Progress.md` (`Current State`, `Active Work & Next Steps`, and `Progress Log`).
4. Update `brain/ProjectStructure.md` or `brain/Architecture.md` if any structural or architectural decision changed.

---

## 3. Non-Negotiable Engineering Guardrails

### Backend (`project/backend/` — NestJS + Prisma + PostgreSQL/PostGIS + BullMQ)
- **Single Repo, Independent Apps:** `project/backend/` and `project/frontend/` are independent folders inside `project/` (no shared workspace package). Keep API contracts synchronized manually via DTOs and frontend `types/`.
- **Dual Entrypoints:** HTTP/SSE API runs via `src/main.ts`; BullMQ background workers run via `src/worker.ts` sharing the same feature modules.
- **Strict Layering (`Controller -> Service -> Repository`):**
  - **Controllers:** Validate Request DTOs, enforce guards/decorators, call Services, return Response DTOs. Never call Repositories or Prisma directly.
  - **Services:** Business rules, transactions, priority scoring, state transitions. Accept Request DTOs, interact with Repositories via DB Models, return Response DTOs via Mappers.
  - **Repositories:** Prisma & raw SQL (PostGIS, `SELECT ... FOR UPDATE`) only. Map DB rows to explicit **DB Models** (`models/*.model.ts`). Never accept/return DTOs or expose raw Prisma types outside the repository.
- **Separation of `common/`, `shared/`, `modules/`:**
  - `src/common/`: Cross-cutting NestJS/HTTP mechanics (guards, filters, interceptors, pipes, base DTOs, `ErrorCode` enum, generic utils).
  - `src/shared/`: Shared infra & cross-domain services (`PrismaService`, `TransactionService`, `PostgisHelper`, Redis, BullMQ, Storage, SMS, Email, SSE, `AuditLogService`, `SystemConfigService`).
  - `src/modules/<feature>/`: Feature modules (`auth`, `doctor`, `hospital`, `care-unit`, `search`, `reservation`, `notification`, `admin`) with `controllers/`, `services/`, `repositories/`, `dtos/`, `models/`, `mappers/`, and `processors/` where needed.
- **Unified API Response Envelope:** Every REST endpoint under `/api/v1` returns `{ success, statusCode, message, data, meta, error }` via `ResponseTransformInterceptor` and `GlobalExceptionFilter` (use `@SkipEnvelope()` only for SSE/file streams).

### Critical Domain & Security Rules (from SRS & Architecture)
- **Concurrency Hold Lock (`SRS §5.5`):** Creating a reservation hold must lock the care unit row (`SELECT ... FOR UPDATE`) inside a single DB transaction, recompute `effective_available = max(available_beds - active_holds, 0)`, and insert the reservation before committing.
- **Hospital Isolation (`BR-2`, `FR-RH-08`, `NFR-SEC-07`):** Hospital staff/admins may only access or modify their own hospital's data; enforce at API guard/service layer and cover with automated tests.
- **Unverified Visibility (`BR-1`, `FR-HOS-02`):** Unverified or suspended hospitals and inactive units must never appear in search results.
- **Auditability (`DR-06`, `FR-AD-03`):** `audit_logs` are append-only and must record availability changes, reservation transitions, verification decisions, config changes, and **every view of patient data**.
- **Soft Deactivation (`DR-03`):** Deactivate hospitals, care units, and users rather than deleting so history stays intact.
- **Security & Localization (`NFR-SEC-*`, `NFR-LOC-01`):** Hash passwords (Argon2id/bcrypt) and OTPs/refresh tokens; encrypt sensitive patient fields at field level; validate `+880` phone numbers; store timestamps in UTC and format for `Asia/Dhaka` with `BDT` currency and `en`/`bn` support.

### Frontend (`project/frontend/` — Next.js App Router + Tailwind + shadcn/ui + TanStack Query)
- **Thin App Router (`src/app/[locale]/...`):** Route groups `(public)`, `(requester)`, `(doctor)`, `(hospital)`, `(admin)` compose components from `src/features/`.
- **Global Response & Error Handling:** Route all HTTP calls through `src/common/api/api-client.ts` (Bearer token attach, single-flight refresh rotation on `401`, envelope parsing -> `ApiError`), with global error handling in TanStack Query's `QueryCache`/`MutationCache` and `mapValidationErrorsToForm()` for form field errors.
- **Mandatory Emergency Notice (`BR-14`, `FR-SR-09`):** All public search and care unit detail pages must display the emergency notice with direct hospital emergency call action.
- **Separation of `common/`, `shared/`, `features/`:** Keep non-UI contracts/utilities in `src/common/`, reusable UI/hooks/providers in `src/shared/`, and domain UI/hooks/schemas in `src/features/<domain>/`.
