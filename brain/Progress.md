# Progress

**Updated:** 2026-12-04

## Current Focus

- In progress: `TASK-007` (frontend auth)
- Next: `TASK-012` (frontend search) → `TASK-010` (frontend hospital admin)

## Log

Latest 10 entries. Move older rows to `brain/archive/progress-YYYY-MM.md`.

| Date | Change |
|---|---|
| 2026-12-04 | `TASK-009` done: reservation `reservation` module — `POST /reservations` holds under `SELECT ... FOR UPDATE` (effective beds = available − active HELD/CONFIRMED; queued to REQUESTED when a hospital allows queuing), one active request per (requester, unit), per-user active cap (config `reservation.max_active_per_user`), age-or-DOB + guardian-for-minor + doctor-diagnosis validation, priority scoring (verified doctor + urgency + waiting) from `reservation.priority_weights`. Requester views (`GET /reservations/me`, `/:id`, cancel). Staff inbox `GET /hospitals/:id/reservations` defaults to open statuses ordered by priority, with confirm/reject(admit/no-show) transitions; holds extended on confirm and released on terminal states; expired holds lazy-released on inbox read. 23 end-to-end checks pass. |
| 2026-12-04 | `TASK-008` done: public `GET /care-units` + `GET /care-units/:id` under a new `search` module. Verified+active hospitals only; CLOSED/inactive units and zero-effective units excluded by default (shown with `includeFull` or `availability=FULL`); effective availability subtracts unexpired HELD/CONFIRMED holds; Haversine distance (no PostGIS); filters for unit type, city/district, radius, facilities all/any, price, hospital type, text; sorting by distance/availability/updated; pagination (default 20). Shared `availability.util.ts` extracted; staff unit detail moved to `GET /hospitals/:hospitalId/care-units/:id`. 38 end-to-end checks pass. |
| 2026-12-04 | `TASK-006` done: hospital onboarding + admin verify/reject/suspend, profile edits flagged for review, staff create/deactivate/reactivate with OTP activation and last-admin guard, care units with facility catalog (8 seeded), availability changes logged old/new under `SELECT ... FOR UPDATE`, effective counts subtract unexpired HELD/CONFIRMED holds, deactivation blocked by active holds, stale flag and 20% LIMITED threshold from `system_config`. 73 end-to-end checks pass. |
| 2026-12-04 | `TASK-005` done: auth module — register + OTP (6 digits, 5 min, 5 attempts, 3 sends/15 min), password and OTP login, rotating refresh tokens, logout, password reset, profile and contact-change re-verification. Global JWT/RBAC guards deny by default; dev OTPs return `devCode`. 28 end-to-end checks pass. |
| 2026-12-04 | `TASK-004` done: unified envelope live — success/error shapes, `ErrorCode`, request-id echo, Prisma error mapping, per-field validation details. Frontend `HealthCheck` shows "API connected" in en/bn against `/api/v1/health`. |
| 2026-12-04 | `TASK-003` done: 16-model Prisma schema + init migration + seed. Raw SQL adds CHECK constraints, one-active-reservation partial index, append-only audit-log trigger. |
| 2026-12-04 | `TASK-002` done: Next.js 16 frontend scaffolded in `application/frontend` — `[locale]` en/bn with `proxy.ts` redirect, Tailwind v4 + shadcn tokens, typed `api-client` with 401 refresh hook, TanStack Query global error toasts, locale switcher. |
| 2026-12-04 | `TASK-001` done: NestJS backend scaffolded in `application/backend` — global `/api/v1` prefix, env validation, Prisma (lazy connect), `TransactionService`, request logging, health route. |
| 2026-12-04 | Restructured brain for Phase 1: `application/` layout, minimal stack (no Docker, Redis, queues, worker, SSE, PostGIS), tests deferred. Scaffold tasks seeded. |
