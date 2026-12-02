# Project Progress

**Project:** Critical Care Unit (ICU / CCU / NICU / PICU) Reservation System (`care_now`)  
**Last Updated:** 2026-12-02  
**Current Phase:** Phase 0 — Documentation Complete, Ready for Project Scaffolding

---

## 1. Current State

| Area | Status | Notes |
|---|---|---|
| Business Requirements (`care_now_brs.md`) | Draft v0.1 Complete | Covers stakeholders, business rules `BR-1`..`BR-14`, requirements `BRQ-1.1`..`BRQ-7.5`, release plan |
| Software Requirements (`care_now_srs.md`) | Draft v0.1 Complete | Covers `FR-*`, `NFR-*`, `DR-*`, `EIR-*`, priority scoring, reservation state machine, concurrency rule |
| System Architecture (`Architecture.md`) | Draft v0.1 Complete | Stack confirmed: Next.js, NestJS + BullMQ Worker, PostgreSQL + PostGIS (Prisma + raw SQL), Redis, SSE, Nginx, Docker Compose |
| Project Structure (`ProjectStructure.md`) | Draft v0.1 Complete | Defined `project/backend/` (`Controller -> Service -> Repository`, DTOs, DB Models, Mappers), `project/frontend/` (App Router, `[locale]`, TanStack Query, global response/error handling), unified JSON envelope; all code/infra under `project/` |
| Agent Instructions (`AGENTS.md`) | Active | Root instruction manual defining read/write rules for `brain/` files |
| OpenCode Agent Setup (`opencode.jsonc`, `.opencode/agents/`) | Active | Default primary agent `pm`; specialist subagents `backend_dev`, `frontend_dev`, `dev_ops`, `reviewer`; OpenCode Go models assigned by role |
| Backend Codebase (`project/backend/`) | Not Started | Pending Phase 0 scaffolding (`TASK-001`..`TASK-006`) |
| Frontend Codebase (`project/frontend/`) | Not Started | Pending Phase 0 scaffolding (`TASK-007`..`TASK-010`) |
| Infrastructure (`project/infra/`, Docker Compose) | Not Started | Pending Phase 0 scaffolding (`TASK-001`, `TASK-002`) |

---

## 2. Active Work & Next Steps

- **Currently In Progress:** None (awaiting start of Phase 0 scaffolding).
- **Immediate Next Tasks:**
  1. `TASK-001`: Initialize `project/` Docker Compose, `.env.example`, and `project/infra/` (Nginx + PostGIS init).
  2. `TASK-002`: Scaffold `project/backend/` NestJS application with dual entrypoints (`main.ts`, `worker.ts`), `common/`, `shared/`, and Prisma + PostGIS setup.
  3. `TASK-007`: Scaffold `project/frontend/` Next.js App Router app with `[locale]` (`en`/`bn`), Tailwind CSS + `shadcn/ui`, `common/api/api-client.ts`, and TanStack Query global response/error handlers.

---

## 3. Confirmed Decisions & Pending Open Questions

### Confirmed (Do Not Re-litigate Unless Explicitly Requested)
- **Repo layout:** Single repo with `brain/` at root and all application code/infra inside `project/` (`project/backend/`, `project/frontend/`, `project/infra/`, Docker Compose, env templates); no shared workspace package between backend and frontend.
- **Backend:** Single NestJS codebase (`src/main.ts` API + `src/worker.ts` BullMQ worker), feature modules with `controllers/`, `services/`, `repositories/`, `dtos/`, `models/`, `mappers/`.
- **API Contract:** Unified `{ success, statusCode, message, data, meta, error }` envelope on `/api/v1` with machine-readable `ErrorCode`s.
- **Frontend:** Next.js App Router, `[locale]` (`en`/`bn`), role-based route groups, Tailwind CSS + `shadcn/ui`, centralized `apiClient` + TanStack Query global error/success handling.
- **Payments:** No online payment or deposit; booking is paid at the hospital (SRS Open Issue 1).
- **Public Bed Visibility:** Public sees both bed counts and status levels (SRS Open Issue 6).

### Pending Decisions (Track Here Until Resolved)
- **SRS Open Issue 3:** Confirm whether hospitals may disable queuing and confirm automatic promotion of highest-priority queued request when a bed frees.
- **SRS Open Issue 7 / 10 / 11:** Legal review of applicable Bangladesh health data regulations, dispute resolution ownership/process, final sizing (`NFR-SCL-01`), and uptime target (`NFR-REL-01`).
- **Architecture Open Decisions:** Backup approach (`RPO <= 15 min`, `RTO <= 1 hour`), scaling approach, local Bangladesh hosting provider, SMS gateway, mapping service, and future S3-compatible object storage provider.
- **Draft DB Schema:** SRS references `care_unit_reservation_schema.sql` (not yet present in `brain/`); Prisma schema must be derived from SRS Section 8 (`DR-01`..`DR-08`) unless the SQL draft is added.

---

## 4. Progress Log

| Date | Summary | Updated By |
|---|---|---|
| 2026-12-02 | Configured OpenCode Go models for `pm`, `build`, `plan`, `explore`, `general`, `backend_dev`, `frontend_dev`, `dev_ops`, and `reviewer`; synced subagent prompts to `project/` paths and added `TASK-031`. | Agent |
| 2026-12-02 | Updated `brain/ProjectStructure.md` to place all application code/infra inside `project/` (`project/backend/`, `project/frontend/`, `project/infra/`, Docker Compose, env). Synced path references in `AGENTS.md`, `brain/Progress.md`, and `brain/TaskList.md`. | Agent |
| 2026-12-02 | Created `brain/ProjectStructure.md` defining repository layout, NestJS `Controller -> Service -> Repository` + DTO/Model/Mapper conventions, Next.js frontend structure, and unified API response/error contract. | Agent |
| 2026-12-02 | Created `brain/Progress.md`, `brain/TaskList.md`, and root `AGENT.md` for ongoing project tracking and agent guidance. | Agent |
