# Tasks

Legend: `[ ]` pending · `[/]` in progress · `[x]` done · `[!]` blocked

Format: `- [ ] TASK-000 | Title | refs | area`

## Now

- [ ] TASK-001 | Scaffold `application/backend` — NestJS, `main.ts`, `app.module.ts`, `common/`, `shared/`, Prisma init, `.env.example`, npm scripts (no worker, no tests) | ProjectStructure §2 | backend
- [ ] TASK-002 | Scaffold `application/frontend` — Next.js App Router, `[locale]` en/bn, Tailwind, shadcn/ui, TanStack Query, `api-client.ts`, providers (no tests) | ProjectStructure §4 | frontend

## Next

- [ ] TASK-003 | Prisma schema from SRS §8 (`DR-01`..`DR-08`) and first migration | SRS §8 | backend
- [ ] TASK-004 | Unified response envelope — `ResponseTransformInterceptor`, `GlobalExceptionFilter`, `ErrorCode` enum | ProjectStructure §3 | backend
- [ ] TASK-005 | Auth module — register, OTP, login, refresh rotation, profile | SRS `FR-AUTH-*` | backend

## Done

_(none yet)_

## Backlog

- [ ] TASK-006 | Hospital and care-unit modules | SRS `FR-RH-*`, `FR-CU-*` | backend
- [ ] TASK-007 | Public search with filters and pagination | SRS `FR-SR-*` | backend
- [ ] TASK-008 | Reservation hold with `SELECT ... FOR UPDATE` and inbox transitions | SRS `FR-RS-*`, `FR-RH-*` | backend
