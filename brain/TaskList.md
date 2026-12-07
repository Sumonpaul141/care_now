# Tasks

Legend: `[ ]` pending · `[/]` in progress · `[x]` done · `[!]` blocked

Format: `- [ ] TASK-000 | Title | refs | area`

## Now

- (none)

## Done

- [x] TASK-017 | Split frontend into `frontend_public` ((public)+(requester)+(hospital)) and `frontend_admin` ((admin) only); duplicate shared `common/`+`shared/` code, separate logins; admin trimmed to `(admin)` + login/verify/reset | ProjectStructure §4 | frontend
- [x] TASK-016 | Platform admin edit hospital — `PATCH /admin/hospitals/:id` authoritative update (no profile-review flag) + `HOSPITAL_UPDATED` audit; **Edit** action beside **Review** in the list; `/[locale]/admin/hospitals/[id]/edit` page reusing the hospital profile editor (review notice hidden) | SRS `FR-HOS-03` | backend, frontend
- [x] TASK-015 | Platform admin create hospital — `POST /admin/hospitals` creates verified hospital + owner (promote/create + OTP) + optional care units atomically; admin create page with Create hospital button | SRS `FR-HOS-03`, `FR-AUTH-*` | backend, frontend
- [x] TASK-014 | Platform admin panel — seed admin, admin users API, hospital review list, admin UI (dashboard/hospitals/users) | SRS `FR-HOS-03`, `FR-AUTH-*` | backend, frontend
- [x] TASK-013 | Role-aware hospital entry points — header console link, profile hospital card, footer link | SRS `FR-HOS-*` | frontend
- [x] TASK-012 | Frontend public search UI — list/detail/map using search API, filters, sort, pagination | SRS `FR-SR-*` | frontend
- [x] TASK-011 | Care-unit update DTO exposes `status` (only CLOSED settable) and service applies it | backend
- [x] TASK-010 | Frontend hospital admin — onboarding, profile, staff, care units, facilities, availability | SRS `FR-HOS-*`, `FR-CU-*` | frontend
- [x] TASK-009 | Reservation hold with `SELECT ... FOR UPDATE` and inbox transitions | SRS `FR-RS-*`, `FR-RH-*` | backend
- [x] TASK-008 | Public search with filters and pagination | SRS `FR-SR-*` | backend
- [x] TASK-007 | Frontend auth module — session provider, token refresh, route guard, register/OTP/login/password-reset screens, profile | SRS `FR-AUTH-*` | frontend
- [x] TASK-006 | Hospital and care-unit modules — onboarding/review, profile-review flag, staff + OTP, units, facility catalog, availability logs/locks | SRS `FR-HOS-*`, `FR-CU-*` | backend
- [x] TASK-005 | Auth module — register, OTP, login, refresh rotation, profile | SRS `FR-AUTH-*` | backend
- [x] TASK-004 | Unified response envelope — `ResponseTransformInterceptor`, `GlobalExceptionFilter`, `ErrorCode` enum | ProjectStructure §3 | backend
- [x] TASK-003 | Prisma schema from SRS §8 (`DR-01`..`DR-08`) and first migration | SRS §8 | backend
- [x] TASK-002 | Scaffold `application/frontend` — Next.js App Router, `[locale]` en/bn, Tailwind, shadcn/ui, TanStack Query, `api-client.ts`, providers (no tests) | ProjectStructure §4 | frontend
- [x] TASK-001 | Scaffold `application/backend` — NestJS, `main.ts`, `app.module.ts`, `common/`, `shared/`, Prisma init, `.env.example`, npm scripts (no worker, no tests) | ProjectStructure §2 | backend

## Backlog
