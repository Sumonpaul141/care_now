# Project Structure & Engineering Conventions

**Project:** Critical Care Unit (ICU / CCU / NICU / PICU) Reservation System (`care_now`)
**Version:** 0.2 — Phase 1
**Related:** [Architecture.md](./Architecture.md) · [CareNowBRS.md](../docs/CareNowBRS.md) · [CareNowSRS.md](../docs/CareNowSRS.md)

Repository layout, backend and frontend structure, the DTO / DB model / mapper boundary, and the API response contract.

---

## 1. Repository Layout

```text
care_now/
├── AGENTS.md
├── brain/                      # architecture, structure, progress, tasks, decisions
│   ├── Architecture.md
│   ├── ProjectStructure.md
│   ├── Decisions.md
│   ├── TaskList.md
│   └── Progress.md
├── docs/                       # BRS and SRS (read-only)
│   ├── CareNowBRS.md
│   └── CareNowSRS.md
└── application/
    ├── backend/                # NestJS API (TypeScript, Prisma)
    ├── frontend_public/        # Next.js web app — public search, auth, requester, hospital console
    └── frontend_admin/         # Next.js web app — platform admin panel only
```

No shared workspace package between the backend and the frontends, and none between the two frontends (shared code is duplicated). No `infra/`, Docker, or CI configs in Phase 1.

---

## 2. Backend (`application/backend/`)

### 2.1 Rules

1. **One entrypoint:** `src/main.ts` boots the HTTP API and the global pipes, filters, and interceptors. There is no worker process.
2. **Strict layering — Controller → Service → Repository:**
   - **Controller:** routing, guards, and input validation through request DTOs. Calls services only. Never injects a repository or Prisma.
   - **Service:** business rules, tenant checks, transactions, state transitions. Gets DB models from repositories and returns response DTOs through mappers.
   - **Repository:** all data access. Maps Prisma records to DB models and never returns raw Prisma types upward.
3. **DTOs at the edges:** request DTOs are validated and transformed; response DTOs are explicitly built by mappers so hashes and internal fields never leak. Controllers never return a model or a Prisma record.
4. **Three top-level folders:** `common/` for framework plumbing, `shared/` for infrastructure and cross-module services, `modules/` for feature business logic.
5. **Transactions:** multi-step writes go through `TransactionService.run()`.
6. **No test scaffolding in Phase 1.** Do not create `test/`, `*.spec.ts`, or `*.e2e-spec.ts` files, and do not add test configuration. Tests are added once the first feature stabilizes (Architecture §7).

```mermaid
flowchart LR
    Req["HTTP request"] --> Guard["Guards & pipes"]
    Guard --> Ctrl["Controller"]
    Ctrl --> Svc["Service"]
    Svc --> Map["Mapper"]
    Svc --> Repo["Repository"]
    Repo --> Model["DB model"]
    Repo --> DB[("PostgreSQL")]
    Ctrl --> Resp["Global response interceptor<br/>& exception filter"]
    Resp --> Out["Unified JSON envelope"]
```

### 2.2 Tree

```text
application/backend/
├── prisma/
│   ├── schema.prisma                    # models, enums, constraints
│   ├── migrations/
│   └── seed.ts                          # master facilities, system config, first admin
└── src/
    ├── main.ts
    ├── app.module.ts
    │
    ├── common/                          # framework-level, domain-agnostic
    │   ├── constants/
    │   ├── decorators/                  # current-user, public, roles, hospital-scoped
    │   ├── dtos/                        # api-response, pagination
    │   ├── enums/                       # error-code, user-role, locale
    │   ├── exceptions/
    │   ├── filters/                     # global-exception.filter.ts
    │   ├── guards/                      # jwt-auth, roles, verified-contact, hospital-tenant
    │   ├── interceptors/                # response-transform, logging, audit-context
    │   ├── middleware/                  # request-id, locale
    │   ├── pipes/                       # global-validation.pipe.ts
    │   └── utils/                       # crypto, phone, date, reference-code
    │
    ├── shared/                          # infrastructure and cross-module services
    │   ├── config/                      # config module, env schema, system-config service
    │   ├── database/                    # prisma.service, transaction.service
    │   ├── security/                    # token.service, password.service (JWT + bcrypt)
    │   ├── storage/                     # storage port + local disk adapter
    │   └── audit/                       # append-only audit writer
    │
    └── modules/                         # one folder per feature
        ├── auth/                        # register, OTP, login, refresh, profile
        ├── doctor/                      # verification application, saved patients
        ├── hospital/                    # onboarding, profile, staff
        ├── care-unit/                   # units, facilities, availability
        ├── search/                      # public/doctor search, filters, pagination
        ├── reservation/                 # holds, lock, priority, inbox, transitions
        ├── notification/                # in-app messages, template text
        └── admin/                       # verification, moderation, config, reports, audit log
```

Every module follows the same shape:

```text
modules/<feature>/
├── <feature>.module.ts
├── controllers/
├── services/
├── repositories/
├── dtos/
│   ├── request/
│   └── response/
├── models/                            # DB models
└── mappers/
```

Add a folder only when the module needs it. Do not pre-create empty folders.

Note: SMS/email delivery and any scheduled work are deferred (Architecture §7). The notification module stores and serves messages; delivery is wired later.

### 2.3 Model / DTO / Mapper contract

| Type | Location | Purpose |
|---|---|---|
| DB model | `models/*.model.ts` | Persistence shape; built by the repository from Prisma records |
| Request DTO | `dtos/request/*.dto.ts` | Validated input (`class-validator` + `class-transformer`) |
| Response DTO | `dtos/response/*.response.dto.ts` | Fields safe for API consumers |
| Mapper | `mappers/*.mapper.ts` | `toModel(record)` in the repository, `toResponseDto(model)` in the service |

---

## 3. API Response Contract

All endpoints live under `/api/v1` and return one envelope, produced by `ResponseTransformInterceptor` (success) and `GlobalExceptionFilter` (errors).

### 3.1 Success

```json
{
  "success": true,
  "statusCode": 200,
  "message": "Reservation hold created successfully",
  "data": {
    "id": "b7f2c1a0-...",
    "referenceCode": "CN-2026-84920",
    "status": "HELD",
    "holdExpiresAt": "2026-12-02T01:47:15.000Z"
  },
  "meta": null,
  "error": null
}
```

Paginated responses put the items in `data` and pagination in `meta`:

```json
{
  "success": true,
  "statusCode": 200,
  "message": "Care units retrieved successfully",
  "data": [{ "id": "...", "name": "Cardiac ICU", "unitType": "CCU", "effectiveAvailableBeds": 3 }],
  "meta": { "page": 1, "limit": 20, "totalItems": 48, "totalPages": 3, "hasNext": true, "hasPrev": false },
  "error": null
}
```

### 3.2 Error

```json
{
  "success": false,
  "statusCode": 409,
  "message": "No beds are effectively available and this hospital does not permit queuing.",
  "data": null,
  "meta": null,
  "error": {
    "code": "RESERVATION_BED_UNAVAILABLE",
    "details": null,
    "timestamp": "2026-12-02T01:32:15.000Z",
    "path": "/api/v1/reservations",
    "requestId": "req_01J..."
  }
}
```

Validation errors set `code: "VALIDATION_ERROR"` and put per-field messages in `error.details`:

```json
"details": [
  { "field": "contactPhone", "constraints": ["contactPhone must be a valid +880 Bangladesh mobile number"] }
]
```

### 3.3 Error codes

| Prefix | Examples | Frontend handling |
|---|---|---|
| `AUTH_*` | `AUTH_UNAUTHORIZED`, `AUTH_TOKEN_EXPIRED`, `AUTH_INVALID_OTP`, `AUTH_OTP_RATE_LIMITED` | Refresh on `AUTH_TOKEN_EXPIRED`, else redirect to login |
| `VALIDATION_*` | `VALIDATION_ERROR`, `VALIDATION_INVALID_FILE` | Bind `error.details` to form fields |
| `RESERVATION_*` | `RESERVATION_BED_UNAVAILABLE`, `RESERVATION_DUPLICATE_PATIENT`, `RESERVATION_LIMIT_EXCEEDED`, `RESERVATION_INVALID_TRANSITION`, `RESERVATION_HOLD_EXPIRED` | Localized alert plus refresh or alternatives |
| `HOSPITAL_*` | `HOSPITAL_NOT_VERIFIED`, `HOSPITAL_SCOPE_FORBIDDEN`, `CARE_UNIT_DEACTIVATION_BLOCKED` | Access or state alert |
| `COMMON_*` | `COMMON_NOT_FOUND`, `COMMON_CONFLICT`, `COMMON_RATE_LIMITED`, `COMMON_INTERNAL_ERROR` | Global error toast |

---

## 4. Frontends (`application/frontend_public/` + `application/frontend_admin/`)

Two independent Next.js apps share the same API but duplicate their `common/` + `shared/` code (no shared package). Separate bearer-token logins.

- `frontend_public/` — `(public)` search + auth, `(requester)` profile/reserve, `(hospital)` hospital console. Features: `auth`, `search`, `hospital`.
- `frontend_admin/` — `(admin)` platform panel only, plus a trimmed `auth` (login + OTP + password reset; no self-register) and the `hospital` feature reused for the hospital editor/badges. Features: `admin`, `auth`, `hospital`.

### 4.1 Rules

1. **App Router with `[locale]` and role route groups.** `en` and `bn` share one tree. Groups `(public)`, `(requester)`, `(doctor)`, `(hospital)`, `(admin)` add layouts and guards without adding URL segments; the groups are split across the two apps (see above). `src/app/` stays thin and composes from `src/features/`.
2. **One API client.** Every request goes through `common/api/api-client.ts`, which attaches the bearer token and `Accept-Language`, performs single-flight refresh on `AUTH_TOKEN_EXPIRED`, and unwraps the envelope. Failures throw a typed `ApiError` with `statusCode`, `code`, `message`, and `details`.
3. **Global query handling.** `common/api/query-client.ts` wires `QueryCache` and `MutationCache` so unhandled `ApiError`s show a localized toast. Form mutations opt out and map `VALIDATION_ERROR` details to fields themselves.
4. **Polling first.** Availability and status views poll with TanStack Query `refetchInterval`. Realtime WebSocket support is added later behind `shared/hooks/use-realtime-availability.ts`; components must not call `WebSocket` or `EventSource` directly.
5. **Three top-level folders:** `common/` plumbing, `shared/` UI and providers, `features/` domain modules.
6. **No test scaffolding in Phase 1.** No `__tests__/`, no test-only dependencies, no test config. Same deferral as the backend (Architecture §7).

```mermaid
flowchart TB
    Page["app/[locale]/(role)/..."] --> Feature["features/<domain>/components + hooks"]
    Feature --> TQ["TanStack Query"]
    TQ --> Client["api-client.ts"]
    Client -->|"success: true"| Data["data + meta"]
    Client -->|"success: false"| Err["ApiError(code, details)"]
    Err --> Toast["Global toast or field errors"]
```

### 4.2 Tree

Each app has the same root shape; only the route groups and features differ.

```text
application/frontend_public/            # public + requester + hospital console
├── next.config.ts · postcss.config.mjs · components.json
└── src/
    ├── proxy.ts                        # / -> /en (or /bn)
    ├── app/
    │   ├── globals.css
    │   └── [locale]/
    │       ├── layout.tsx              # AppProviders + LocaleProvider
    │       ├── error.tsx · not-found.tsx
    │       ├── (public)/               # home, search, care-unit detail, auth (incl. register)
    │       ├── (requester)/            # profile, reserve
    │       └── (hospital)/             # onboarding, overview, profile, staff, units
    │
    ├── common/                         # api, types, constants, i18n, utils
    ├── shared/                         # ui, layout, feedback, providers
    └── features/
        ├── auth/                       # login, register, verify, reset, profile, guards
        ├── search/                     # public search list/detail/reserve
        └── hospital/                   # hospital console + shared badges/profile editor

application/frontend_admin/             # platform admin panel only
├── next.config.ts · postcss.config.mjs · components.json
└── src/
    ├── proxy.ts                        # / -> /en/admin
    ├── app/
    │   ├── globals.css
    │   └── [locale]/
    │       ├── layout.tsx              # AppProviders + LocaleProvider
    │       ├── error.tsx · not-found.tsx
    │       ├── (public)/auth/          # login, verify, forgot/reset password (no register)
    │       └── (admin)/                # dashboard, hospitals (list/new/edit), users
    │
    ├── common/                         # api, types, constants, i18n, utils
    ├── shared/                         # ui, layout, feedback, providers
    └── features/
        ├── admin/                      # platform admin views + api
        ├── auth/                       # login, verify, reset, guards
        └── hospital/                   # reused HospitalProfileEditor + badges
```

Each feature folder uses the same shape: `api/` (hooks), `components/`, `schemas/` (Zod), `types/`.

---

## 5. Naming

| Artifact | Convention | Example |
|---|---|---|
| Folders and files | `kebab-case` | `care-unit/`, `api-client.ts` |
| Controllers | `<Feature>Controller` | `reservation.controller.ts` |
| Services | `<Feature>Service` | `reservation.service.ts` |
| Repositories | `<Entity>Repository` | `reservation.repository.ts` |
| Request DTOs | `<Action><Entity>Dto` | `create-reservation.dto.ts` |
| Response DTOs | `<Entity>ResponseDto` | `reservation.response.dto.ts` |
| DB models | `<Entity>Model` | `reservation.model.ts` |
| Mappers | `<Feature>Mapper` | `reservation.mapper.ts` |
| Query hooks | `use<Action><Resource>Query` / `Mutation` | `useSearchCareUnitsQuery` |
| Components | `PascalCase` component, `kebab-case.tsx` file | `HoldCountdownBanner` in `hold-countdown-banner.tsx` |
| API routes | plural nouns, kebab-case, `/api/v1` prefix | `/api/v1/care-units` |

---

## 6. Key Flows

1. **Bed hold (backend):** `ReservationService.create()` → `TransactionService.run()` → `CareUnitRepository.lockForUpdate()` (`SELECT ... FOR UPDATE`) → recompute `effective_available = max(available_beds - active_holds, 0)` → insert `HELD` or `REQUESTED` reservation + `ReservationEvent` + audit entry → commit → map `ReservationModel` to `ReservationResponseDto`.
2. **Availability read (frontend):** the page renders a search feature component → TanStack Query calls `apiClient` with `refetchInterval` → envelope unwrapped → stale rows still show a "last updated over 6 h" badge (`FR-AV-05`).
3. **Error handling (frontend):** `apiClient` unwraps `{ success: true, data, meta }`; on `!res.ok` or `success === false` it throws `ApiError`; form mutations map validation details to fields, everything else reaches the global cache handler for a toast or re-authentication.
