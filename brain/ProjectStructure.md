# Project Structure & Engineering Conventions

**Project:** Critical Care Unit (ICU / CCU / NICU / PICU) Reservation System (`care_now`)  
**Version:** 0.1 (Draft)  
**Related documents:** [Architecture.md](./Architecture.md), [care_now_brs.md](./care_now_brs.md), [care_now_srs.md](./care_now_srs.md)

This document defines the repository layout, backend and frontend folder structures, architectural patterns, DTO/DB model boundaries, and the global API success/error response handling contract.

---

## 1. Repository Layout

The project uses a **single repository** with `brain/` for architecture/requirement docs and a `project/` directory containing all application code and infrastructure (`backend/`, `frontend/`, `infra/`, Docker Compose, and environment templates). There is no shared workspace package between backend and frontend.

```text
care_now/
├── brain/                              # BRS, SRS, Architecture, ProjectStructure docs
│   ├── Architecture.md
│   ├── ProjectStructure.md
│   ├── care_now_brs.md
│   └── care_now_srs.md
├── project/                            # All application code and infrastructure
│   ├── backend/                        # NestJS API + BullMQ Worker (TypeScript, Prisma, PostGIS)
│   ├── frontend/                       # Next.js App Router Web App (TypeScript, Tailwind, shadcn/ui)
│   ├── infra/                          # Reverse proxy, DB init, deployment configs
│   │   ├── nginx/
│   │   │   ├── nginx.conf
│   │   │   └── conf.d/
│   │   │       └── default.conf        # Rate limiting, TLS, SSE proxy rules
│   │   └── postgres/
│   │       └── init-postgis.sql        # Enables PostGIS extension on DB init
│   ├── docker-compose.yml              # Base services (postgres, redis, api, worker, web, nginx)
│   ├── docker-compose.dev.yml          # Local development overrides (hot reload, exposed ports)
│   ├── docker-compose.prod.yml         # Production overrides
│   ├── .env.example                    # Environment template
│   └── README.md
├── AGENTS.md
└── opencode.jsonc
```

---

## 2. Backend Architecture & Structure (`project/backend/`)

### 2.1 Core Architectural Rules

1. **Dual Entrypoints, Single Codebase:**
   - `src/main.ts` boots the HTTP/SSE NestJS API server (`/api/v1`).
   - `src/worker.ts` boots a headless NestJS application context (`NestFactory.createApplicationContext`) running BullMQ workers and scheduled jobs (hold expiry, priority waiting-time refresh, stale-data reminders, response-window escalations, notification retries).
   - Both entrypoints reuse the same feature `services/`, `repositories/`, `models/`, and `shared/` infrastructure.
2. **Strict Layered Flow (`Controller -> Service -> Repository`):**
   - **Controllers** handle HTTP routing, guards, swagger docs, and input validation via Request DTOs. They only call Services and return Response DTOs. They **never** inject Repositories or Prisma.
   - **Services** enforce business logic, RBAC/tenant isolation checks, database transactions, priority scoring, and state transitions. They call Repositories (receiving DB Models) and transform DB Models into Response DTOs via Mappers.
   - **Repositories** encapsulate all data access (Prisma queries and raw SQL for PostGIS spatial filters and `SELECT ... FOR UPDATE` row locking). Repositories map raw Prisma records to/from explicit **DB Models** (`models/`) and **never** accept or return DTOs or leak raw Prisma client types to upper layers.
3. **Data Passes Through DTOs:**
   - Incoming payloads enter through validated **Request DTOs** (`class-validator` + `class-transformer`).
   - Outgoing payloads leave exclusively through **Response DTOs** (explicitly mapped in `mappers/` so sensitive fields like password hashes, OTP hashes, or internal fields are never leaked).
4. **Separation of `common/`, `shared/`, and `modules/`:**
   - `src/common/`: Framework-level cross-cutting concerns (guards, filters, interceptors, pipes, decorators, base response DTOs, exception classes, generic helpers). Contains **no** domain or infrastructure client logic.
   - `src/shared/`: Shared infrastructure and cross-domain services (Prisma/transaction manager, Redis, BullMQ setup, storage provider, SMS/Email gateways, SSE broadcaster, append-only AuditLog service, system config service).
   - `src/modules/`: Self-contained, feature-based business modules.

```mermaid
flowchart LR
    Req["HTTP / SSE Request"] --> Guard["Guards & Pipes<br/>(JWT, RBAC, ValidationPipe)"]
    Guard --> Ctrl["Controller<br/>(Request DTO -> Response DTO)"]
    Ctrl --> Svc["Service<br/>(Business Logic & Transactions)"]
    Svc --> Map["Mapper<br/>(Model <-> DTO)"]
    Svc --> Repo["Repository<br/>(Prisma + PostGIS / FOR UPDATE)"]
    Repo --> Model["DB Model<br/>(Domain Entity Class)"]
    Repo --> DB[("PostgreSQL + PostGIS")]
    Ctrl --> RespInt["Global ResponseInterceptor<br/>& ExceptionFilter"]
    RespInt --> Res["Unified JSON Envelope"]
```

---

### 2.2 Backend Folder Tree

```text
project/backend/
├── prisma/
│   ├── schema.prisma                   # PostgreSQL + PostGIS models, enums, constraints
│   ├── migrations/                     # Versioned SQL migrations (including raw PostGIS & check constraints)
│   └── seed.ts                         # Master facilities, default system_config, initial platform admin
├── test/
│   ├── unit/                           # Mirror of module service & mapper unit tests
│   ├── integration/                    # Repository + Postgres/PostGIS + concurrency lock tests
│   └── e2e/                            # End-to-end API & isolation tests (NFR-SEC-07)
├── src/
│   ├── main.ts                         # API entrypoint (CORS, Helmet, versioning, Swagger, global pipes/filters/interceptors)
│   ├── worker.ts                       # Worker entrypoint (BullMQ processors & repeatable schedulers)
│   ├── app.module.ts                   # Root API module
│   ├── worker.module.ts                # Root Worker module
│   │
│   ├── common/                         # Cross-cutting HTTP/framework layer (domain-agnostic)
│   │   ├── constants/
│   │   │   ├── app.constants.ts        # API prefix, default pagination, +880 regex, Asia/Dhaka TZ
│   │   │   └── injection-tokens.ts
│   │   ├── decorators/
│   │   │   ├── current-user.decorator.ts
│   │   │   ├── public.decorator.ts     # Marks guest endpoints (FR-SR-01)
│   │   │   ├── roles.decorator.ts      # Role-based access metadata
│   │   │   ├── hospital-scoped.decorator.ts
│   │   │   ├── skip-envelope.decorator.ts   # Bypass ResponseTransformInterceptor (e.g. SSE / CSV stream)
│   │   │   └── api-envelope.decorator.ts    # OpenAPI schema wrapper for ApiSuccessResponse<T>
│   │   ├── dtos/
│   │   │   ├── api-response.dto.ts     # ApiSuccessResponseDto<T>, ApiErrorResponseDto
│   │   │   ├── pagination-query.dto.ts # page, limit, sortBy, sortOrder
│   │   │   └── pagination-meta.dto.ts  # page, limit, totalItems, totalPages, hasNext, hasPrev
│   │   ├── enums/
│   │   │   ├── error-code.enum.ts      # Machine-readable error codes (e.g., AUTH_INVALID_OTP, BED_UNAVAILABLE)
│   │   │   ├── user-role.enum.ts       # PUBLIC, DOCTOR, HOSPITAL_STAFF, HOSPITAL_ADMIN, PLATFORM_ADMIN
│   │   │   └── locale.enum.ts          # EN, BN
│   │   ├── exceptions/
│   │   │   ├── app.exception.ts        # Base AppException(errorCode, statusCode, message, details?)
│   │   │   └── domain.exceptions.ts    # ConflictException, ForbiddenHospitalScopeException, HoldExpiredException
│   │   ├── filters/
│   │   │   └── global-exception.filter.ts   # Normalizes AppException, HttpException, Prisma errors -> ApiErrorResponse
│   │   ├── guards/
│   │   │   ├── jwt-auth.guard.ts       # Deny-by-default unless @Public() (FR-AUTH-04)
│   │   │   ├── roles.guard.ts
│   │   │   ├── verified-contact.guard.ts    # Blocks unverified users from reserving (FR-RS-01)
│   │   │   └── hospital-tenant.guard.ts     # Enforces hospital isolation (FR-RH-08, NFR-SEC-07)
│   │   ├── interceptors/
│   │   │   ├── response-transform.interceptor.ts  # Wraps controller return values into ApiSuccessResponse
│   │   │   ├── logging.interceptor.ts             # Structured request/latency logs (NFR-OBS-01)
│   │   │   └── audit-context.interceptor.ts       # Captures actor, IP, user-agent, requestId
│   │   ├── middleware/
│   │   │   ├── request-id.middleware.ts
│   │   │   └── locale.middleware.ts    # Resolves en/bn from Accept-Language
│   │   ├── pipes/
│   │   │   └── global-validation.pipe.ts    # Whitelist, transform, maps ValidationError[] -> error.details
│   │   └── utils/
│   │       ├── crypto.util.ts          # Argon2id/bcrypt password & SHA-256 OTP/token hashing, field encryption
│   │       ├── phone.util.ts           # +880 validation & normalization
│   │       ├── date.util.ts            # UTC storage / Asia/Dhaka conversion helpers
│   │       └── reference-code.util.ts  # Human-friendly reservation code generator
│   │
│   ├── shared/                         # Shared infrastructure & cross-module services
│   │   ├── config/
│   │   │   ├── config.module.ts
│   │   │   ├── env.schema.ts           # Zod/Joi validation of environment variables
│   │   │   └── system-config.service.ts     # Reads/caches admin-configurable parameters (hold mins, weights, stale hours)
│   │   ├── database/
│   │   │   ├── database.module.ts
│   │   │   ├── prisma.service.ts
│   │   │   ├── transaction.service.ts  # Runs Prisma $transaction & exposes tx client to repositories
│   │   │   └── postgis.helper.ts       # Spatial distance & bounding queries
│   │   ├── redis/
│   │   │   ├── redis.module.ts
│   │   │   └── redis.service.ts
│   │   ├── queue/
│   │   │   ├── queue.module.ts
│   │   │   └── queue.constants.ts      # Queue names: RESERVATION_JOBS, NOTIFICATION_JOBS, AVAILABILITY_JOBS
│   │   ├── sse/
│   │   │   ├── sse.module.ts
│   │   │   └── sse.service.ts          # Broadcasts care-unit availability updates to connected clients
│   │   ├── storage/
│   │   │   ├── storage.module.ts
│   │   │   ├── storage.interface.ts    # Abstract StoragePort (upload, getSignedUrl, delete)
│   │   │   ├── local-storage.adapter.ts     # Initial local disk storage (Architecture.md §1)
│   │   │   └── s3-storage.adapter.ts        # Future S3-compatible provider adapter
│   │   ├── sms/
│   │   │   ├── sms.module.ts
│   │   │   ├── sms-gateway.interface.ts
│   │   │   └── sms-gateway.service.ts
│   │   ├── email/
│   │   │   ├── email.module.ts
│   │   │   └── email.service.ts
│   │   └── audit/                      # Shared append-only audit writer (DR-06, FR-AD-03)
│   │       ├── audit.module.ts
│   │       ├── services/
│   │       │   └── audit-log.service.ts
│   │       ├── repositories/
│   │       │   └── audit-log.repository.ts
│   │       └── models/
│   │           └── audit-log.model.ts
│   │
│   └── modules/                        # Feature-based domain modules
│       ├── auth/                       # Registration, OTP, Login, JWT Refresh, Password Reset, Profile
│       │   ├── auth.module.ts
│       │   ├── controllers/
│       │   │   ├── auth.controller.ts
│       │   │   └── profile.controller.ts
│       │   ├── services/
│       │   │   ├── auth.service.ts
│       │   │   ├── otp.service.ts
│       │   │   └── token.service.ts
│       │   ├── repositories/
│       │   │   ├── user.repository.ts
│       │   │   ├── otp-verification.repository.ts
│       │   │   └── refresh-token.repository.ts
│       │   ├── dtos/
│       │   │   ├── request/
│       │   │   │   ├── register.dto.ts
│       │   │   │   ├── login.dto.ts
│       │   │   │   ├── otp-request.dto.ts
│       │   │   │   ├── otp-verify.dto.ts
│       │   │   │   ├── refresh-token.dto.ts
│       │   │   │   └── update-profile.dto.ts
│       │   │   └── response/
│       │   │       ├── auth-tokens.response.dto.ts
│       │   │       └── user-profile.response.dto.ts
│       │   ├── models/
│       │   │   ├── user.model.ts
│       │   │   ├── otp-verification.model.ts
│       │   │   └── refresh-token.model.ts
│       │   └── mappers/
│       │       └── auth.mapper.ts
│       │
│       ├── doctor/                     # Doctor verification application, license uniqueness, saved patients
│       │   ├── doctor.module.ts
│       │   ├── controllers/
│       │   │   └── doctor.controller.ts
│       │   ├── services/
│       │   │   └── doctor.service.ts
│       │   ├── repositories/
│       │   │   └── doctor-profile.repository.ts
│       │   ├── dtos/
│       │   │   ├── request/
│       │   │   │   └── apply-doctor.dto.ts
│       │   │   └── response/
│       │   │       └── doctor-profile.response.dto.ts
│       │   ├── models/
│       │   │   └── doctor-profile.model.ts
│       │   └── mappers/
│       │       └── doctor.mapper.ts
│       │
│       ├── hospital/                   # Hospital onboarding, profile updates, staff management
│       │   ├── hospital.module.ts
│       │   ├── controllers/
│       │   │   ├── hospital.controller.ts
│       │   │   └── hospital-staff.controller.ts
│       │   ├── services/
│       │   │   ├── hospital.service.ts
│       │   │   └── hospital-staff.service.ts
│       │   ├── repositories/
│       │   │   ├── hospital.repository.ts
│       │   │   └── hospital-staff.repository.ts
│       │   ├── dtos/
│       │   │   ├── request/
│       │   │   └── response/
│       │   ├── models/
│       │   │   ├── hospital.model.ts
│       │   │   └── hospital-staff.model.ts
│       │   └── mappers/
│       │       └── hospital.mapper.ts
│       │
│       ├── care-unit/                  # Care units (ICU/CCU/NICU/PICU), facilities, availability & SSE stream
│       │   ├── care-unit.module.ts
│       │   ├── controllers/
│       │   │   ├── care-unit.controller.ts
│       │   │   ├── availability.controller.ts
│       │   │   ├── facility.controller.ts
│       │   │   └── availability-sse.controller.ts
│       │   ├── services/
│       │   │   ├── care-unit.service.ts
│       │   │   ├── availability.service.ts
│       │   │   └── facility.service.ts
│       │   ├── repositories/
│       │   │   ├── care-unit.repository.ts
│       │   │   ├── facility.repository.ts
│       │   │   └── availability-log.repository.ts
│       │   ├── processors/
│       │   │   └── stale-availability.processor.ts  # Reminds staff after 6h stale threshold (FR-AV-05)
│       │   ├── dtos/
│       │   │   ├── request/
│       │   │   └── response/
│       │   ├── models/
│       │   │   ├── care-unit.model.ts
│       │   │   ├── facility.model.ts
│       │   │   └── availability-log.model.ts
│       │   └── mappers/
│       │       └── care-unit.mapper.ts
│       │
│       ├── search/                     # Guest/public/doctor PostGIS search, filters, sorting, pagination
│       │   ├── search.module.ts
│       │   ├── controllers/
│       │   │   └── search.controller.ts
│       │   ├── services/
│       │   │   └── search.service.ts
│       │   ├── repositories/
│       │   │   └── search.repository.ts     # Raw PostGIS SQL + effective availability computation
│       │   ├── dtos/
│       │   │   ├── request/
│       │   │   │   └── search-care-units.query.dto.ts
│       │   │   └── response/
│       │   │       ├── care-unit-search-item.response.dto.ts
│       │   │       └── care-unit-detail.response.dto.ts
│       │   ├── models/
│       │   │   └── search-result.model.ts
│       │   └── mappers/
│       │       └── search.mapper.ts
│       │
│       ├── reservation/                # Holds, concurrency lock, priority scoring, inbox, state transitions
│       │   ├── reservation.module.ts
│       │   ├── controllers/
│       │   │   ├── reservation.controller.ts        # Requester endpoints
│       │   │   └── hospital-inbox.controller.ts     # Hospital staff confirm/reject/admit/no-show
│       │   ├── services/
│       │   │   ├── reservation.service.ts           # SELECT FOR UPDATE hold creation & cancellation
│       │   │   ├── hospital-inbox.service.ts        # Confirm, reject, admit, no-show transitions
│       │   │   └── priority-scoring.service.ts      # Configurable score & breakdown calculation
│       │   ├── repositories/
│       │   │   ├── reservation.repository.ts        # Row locks, duplicate checks, queue promotion
│       │   │   ├── patient.repository.ts            # Field-encrypted patient records (DR-05)
│       │   │   └── reservation-event.repository.ts
│       │   ├── processors/
│       │   │   ├── hold-expiry.processor.ts         # Marks expired holds every <=1 min & promotes next queued
│       │   │   ├── priority-refresh.processor.ts    # Refreshes waiting-time score every 5 min (FR-PR-05)
│       │   │   └── response-escalation.processor.ts # Alerts admin after 10/30 min without decision (FR-RH-07)
│       │   ├── dtos/
│       │   │   ├── request/
│       │   │   └── response/
│       │   ├── models/
│       │   │   ├── reservation.model.ts
│       │   │   ├── patient.model.ts
│       │   │   └── reservation-event.model.ts
│       │   └── mappers/
│       │       └── reservation.mapper.ts
│       │
│       ├── notification/               # SMS, email, in-app delivery, EN/BN templates, retries
│       │   ├── notification.module.ts
│       │   ├── controllers/
│       │   │   └── notification.controller.ts
│       │   ├── services/
│       │   │   ├── notification.service.ts
│       │   │   └── template.service.ts      # EN & BN templates (FR-NT-05)
│       │   ├── repositories/
│       │   │   └── notification.repository.ts
│       │   ├── processors/
│       │   │   └── notification-delivery.processor.ts # Retries up to 3x + SMS fallback (NFR-REL-05)
│       │   ├── dtos/
│       │   │   ├── request/
│       │   │   └── response/
│       │   ├── models/
│       │   │   └── notification.model.ts
│       │   └── mappers/
│       │       └── notification.mapper.ts
│       │
│       └── admin/                      # Verification queues, suspensions, catalog, config, reports, audit viewer
│           ├── admin.module.ts
│           ├── controllers/
│           │   ├── admin-verification.controller.ts
│           │   ├── admin-moderation.controller.ts
│           │   ├── admin-config.controller.ts
│           │   ├── admin-report.controller.ts
│           │   └── admin-audit.controller.ts
│           ├── services/
│           │   ├── admin-verification.service.ts
│           │   ├── admin-moderation.service.ts
│           │   ├── admin-config.service.ts
│           │   ├── admin-report.service.ts
│           │   └── admin-audit.service.ts
│           ├── repositories/
│           │   ├── admin-report.repository.ts
│           │   └── misuse-report.repository.ts
│           ├── dtos/
│           │   ├── request/
│           │   └── response/
│           ├── models/
│           │   ├── system-config.model.ts
│           │   └── misuse-report.model.ts
│           └── mappers/
│               └── admin.mapper.ts
```

---

### 2.3 Backend Pattern Contract (DTOs, Models, Mappers)

Every feature module enforces strict boundary typing:

1. **DB Model (`models/*.model.ts`):** Represents the domain/persistence shape inside the backend. Repositories convert Prisma entities (or raw SQL rows) into DB Models.
2. **Request DTO (`dtos/request/*.dto.ts`):** Validated with `class-validator` (`@IsString()`, `@IsEnum()`, `@Matches()`, etc.) and transformed by `GlobalValidationPipe`.
3. **Response DTO (`dtos/response/*.response.dto.ts`):** Explicitly lists fields safe for API consumers.
4. **Mapper (`mappers/*.mapper.ts`):** Pure static/injectable functions:
   - `toModel(prismaRecord)` (used inside Repository)
   - `toResponseDto(model)` / `toPaginatedResponseDto(models, meta)` (used inside Service)

> [!IMPORTANT]
> Controllers **never** return a DB Model or Prisma record directly. Even if a field matches 1:1, the Service passes the DB Model through the Mapper to construct a Response DTO.

---

## 3. Common API Response & Error Contract

All REST endpoints under `/api/v1` return a **single unified JSON envelope**, enforced globally by `ResponseTransformInterceptor` (for successes) and `GlobalExceptionFilter` (for all errors). Exceptions are SSE streams and CSV file downloads decorated with `@SkipEnvelope()`.

### 3.1 Success Envelope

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

For paginated endpoints, `data` is the item array and `meta` holds pagination metadata:

```json
{
  "success": true,
  "statusCode": 200,
  "message": "Care units retrieved successfully",
  "data": [
    {
      "id": "...",
      "name": "Cardiac ICU",
      "unitType": "CCU",
      "effectiveAvailableBeds": 3
    }
  ],
  "meta": {
    "page": 1,
    "limit": 20,
    "totalItems": 48,
    "totalPages": 3,
    "hasNext": true,
    "hasPrev": false
  },
  "error": null
}
```

### 3.2 Error Envelope

Every 4xx/5xx error (validation failures, business rule violations, auth/RBAC errors, database constraint errors, unexpected 500s) is normalized into:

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

For DTO validation errors (`400 Bad Request`), `error.details` carries structured per-field messages so the frontend can bind errors directly to form inputs or render them globally:

```json
{
  "success": false,
  "statusCode": 400,
  "message": "Validation failed",
  "data": null,
  "meta": null,
  "error": {
    "code": "VALIDATION_ERROR",
    "details": [
      {
        "field": "contactPhone",
        "constraints": ["contactPhone must be a valid +880 Bangladesh mobile number"]
      }
    ],
    "timestamp": "2026-12-02T01:32:15.000Z",
    "path": "/api/v1/auth/register",
    "requestId": "req_01J..."
  }
}
```

### 3.3 Standard Machine-Readable Error Codes (`ErrorCode`)

| Prefix | Example Codes | Handling Hint (Frontend) |
|---|---|---|
| `AUTH_*` | `AUTH_UNAUTHORIZED`, `AUTH_TOKEN_EXPIRED`, `AUTH_INVALID_OTP`, `AUTH_OTP_RATE_LIMITED`, `AUTH_FORBIDDEN` | Trigger refresh on `AUTH_TOKEN_EXPIRED`; redirect to login if refresh fails |
| `VALIDATION_*` | `VALIDATION_ERROR`, `VALIDATION_INVALID_FILE` | Bind `error.details` to form fields |
| `RESERVATION_*` | `RESERVATION_BED_UNAVAILABLE`, `RESERVATION_DUPLICATE_PATIENT`, `RESERVATION_LIMIT_EXCEEDED`, `RESERVATION_INVALID_TRANSITION`, `RESERVATION_HOLD_EXPIRED` | Show localized alert banner & suggest refresh/alternatives |
| `HOSPITAL_*` | `HOSPITAL_NOT_VERIFIED`, `HOSPITAL_SCOPE_FORBIDDEN`, `CARE_UNIT_DEACTIVATION_BLOCKED` | Show access/state alert |
| `COMMON_*` | `COMMON_NOT_FOUND`, `COMMON_CONFLICT`, `COMMON_RATE_LIMITED`, `COMMON_INTERNAL_ERROR` | Global error toast / fallback UI |

---

## 4. Frontend Architecture & Structure (`project/frontend/`)

### 4.1 Core Architectural Rules

1. **Next.js App Router + `[locale]` + Role-Based Route Groups:**
   - Top-level locale segment `[locale]` supports `en` (English) and `bn` (Bengali) per NFR-LOC-01.
   - Route groups (`(public)`, `(requester)`, `(doctor)`, `(hospital)`, `(admin)`) organize pages by user role without adding extra URL segments, and apply role-specific layouts and route guards.
   - `src/app/` files stay thin: they compose Server/Client page shells from `src/features/`.
2. **Global Success & Error Handling:**
   - All API requests go through a single `apiClient` (`src/common/api/api-client.ts`).
   - `apiClient` attaches the `Authorization: Bearer <token>` header, sends `Accept-Language: <locale>`, handles **single-flight JWT refresh-token rotation** on `401` (`AUTH_TOKEN_EXPIRED`), and parses the backend's unified `{ success, statusCode, message, data, meta, error }` envelope.
   - When `success === false` (or network failure), `apiClient` throws a typed `ApiError` containing `statusCode`, `code`, `message`, and `details`.
   - TanStack Query's global `QueryCache` and `MutationCache` (`src/common/api/query-client.ts`) catch unhandled `ApiError`s globally and display localized toast notifications (unless a call opts out for inline form field mapping).
   - Successful mutations can optionally surface `response.message` via a global success toast helper.
3. **Feature-Based Separation:**
   - `src/common/`: Non-UI cross-cutting plumbing (API client, envelope types, `ApiError`, i18n dictionaries, formatters, constants).
   - `src/shared/`: Reusable UI primitives (`shadcn/ui`), layout shells (`Navbar`, `EmergencyBanner` required by BR-14/FR-SR-09), cross-feature hooks (`useSse`, `useAuth`, `useGeolocation`), and app providers.
   - `src/features/`: Self-contained domain modules matching backend capabilities (`auth`, `search`, `care-unit`, `reservation`, `doctor`, `hospital`, `notification`, `admin`).

```mermaid
flowchart TB
    Page["App Router Page<br/>app/[locale]/(role)/..."] --> Feature["Feature Module<br/>features/<domain>/components + hooks"]
    Feature --> TQ["TanStack Query<br/>(QueryCache / MutationCache Global Handlers)"]
    TQ --> Client["Global apiClient<br/>(JWT + Refresh Rotation + Envelope Parser)"]
    Client -->|"success: true"| Unwrap["Returns typed data + meta<br/>(Optional global success toast)"]
    Client -->|"success: false"| Err["Throws typed ApiError(code, details)"]
    Err --> GlobalToast["Global Error Toast / Auth Redirect<br/>or Form Field Error Binding"]
```

---

### 4.2 Frontend Folder Tree

```text
project/frontend/
├── public/
│   ├── icons/
│   └── images/
├── next.config.ts
├── tailwind.config.ts
├── components.json                     # shadcn/ui configuration
├── middleware.ts                       # Locale detection/routing (en/bn) & auth session hint checks
├── package.json
└── src/
    ├── app/                            # Next.js App Router (thin routing layer)
    │   ├── layout.tsx
    │   ├── globals.css
    │   └── [locale]/
    │       ├── layout.tsx              # Wraps AppProviders (I18n, QueryClient, Auth, Toaster)
    │       ├── error.tsx               # Global route-segment error boundary
    │       ├── not-found.tsx
    │       ├── (public)/
    │       │   ├── layout.tsx          # Public header + mandatory EmergencyBanner (FR-SR-09)
    │       │   ├── page.tsx            # Home + quick search bar
    │       │   ├── search/
    │       │   │   └── page.tsx        # Care unit search results + filters + map view toggle
    │       │   ├── care-units/
    │       │   │   └── [id]/page.tsx   # Care unit detail page + emergency call + reserve CTA
    │       │   └── auth/
    │       │       ├── login/page.tsx
    │       │       ├── register/page.tsx
    │       │       ├── verify-otp/page.tsx
    │       │       └── forgot-password/page.tsx
    │       ├── (requester)/
    │       │   ├── layout.tsx          # Authenticated requester layout
    │       │   ├── reservations/
    │       │   │   ├── page.tsx        # My reservations list
    │       │   │   ├── new/page.tsx    # Reservation submission form (public + doctor clinical fields)
    │       │   │   └── [id]/page.tsx   # Status timeline & live hold countdown
    │       │   ├── notifications/page.tsx
    │       │   └── profile/page.tsx
    │       ├── (doctor)/
    │       │   ├── layout.tsx          # Doctor role layout
    │       │   └── doctor/
    │       │       ├── apply/page.tsx  # BMDC registration & document upload
    │       │       └── dashboard/page.tsx
    │       ├── (hospital)/
    │       │   ├── layout.tsx          # Hospital staff/admin sidebar layout
    │       │   └── hospital/
    │       │       ├── onboarding/page.tsx
    │       │       ├── availability/page.tsx     # Quick <=3-tap availability board (FR-AV-01, FR-AV-06)
    │       │       ├── units/page.tsx            # Care units & facilities CRUD
    │       │       ├── inbox/
    │       │       │   ├── page.tsx              # Priority-sorted request inbox
    │       │       │   └── [id]/page.tsx         # Request detail + priority breakdown + actions
    │       │       ├── staff/page.tsx
    │       │       └── profile/page.tsx
    │       └── (admin)/
    │           ├── layout.tsx          # Platform admin sidebar layout
    │           └── admin/
    │               ├── verifications/page.tsx    # Hospital & doctor verification queues
    │               ├── moderation/page.tsx       # Users, hospitals, doctors & misuse reports
    │               ├── facilities/page.tsx       # Master facility catalog
    │               ├── config/page.tsx           # Hold times, scoring weights, stale thresholds
    │               ├── reports/page.tsx          # Analytics & CSV export
    │               └── audit-logs/page.tsx       # Append-only audit log viewer
    │
    ├── common/                         # Global non-UI plumbing, contracts & utilities
    │   ├── api/
    │   │   ├── api-client.ts           # Fetch wrapper: JWT attach, 401 refresh lock, envelope unwrapping
    │   │   ├── api-error.ts            # Typed ApiError class + field validation helper
    │   │   ├── query-client.ts         # TanStack QueryClient with global error/success handlers
    │   │   └── endpoints.ts            # Centralized /api/v1 endpoint path builders
    │   ├── types/
    │   │   ├── api-response.types.ts   # ApiSuccessResponse<T>, ApiErrorResponse, PaginationMeta, ErrorCode
    │   │   └── common.types.ts         # UserRole, Locale, Urgency, ReservationStatus, UnitType
    │   ├── constants/
    │   │   ├── routes.constants.ts
    │   │   ├── app.constants.ts        # +880 regex, max file size 5MB, default page size 20
    │   │   └── storage-keys.constants.ts
    │   ├── i18n/
    │   │   ├── config.ts
    │   │   └── messages/
    │   │       ├── en.json
    │   │       └── bn.json
    │   └── utils/
    │       ├── cn.ts
    │       ├── date.utils.ts           # Asia/Dhaka formatting, relative "last updated" & countdown helpers
    │       ├── currency.utils.ts       # BDT formatting
    │       ├── phone.utils.ts          # +880 formatting/validation
    │       └── form-error.utils.ts     # Maps ApiError.details -> react-hook-form setError
    │
    ├── shared/                         # Reusable UI components, global layout, hooks, providers
    │   ├── components/
    │   │   ├── ui/                     # shadcn/ui primitives (button, card, badge, dialog, input, table, etc.)
    │   │   ├── layout/
    │   │   │   ├── navbar.tsx
    │   │   │   ├── dashboard-sidebar.tsx
    │   │   │   ├── emergency-banner.tsx     # Permanent emergency call notice (BR-14 / FR-SR-09)
    │   │   │   ├── locale-switcher.tsx      # EN / বাংলা toggle
    │   │   │   └── role-guard.tsx
    │   │   └── feedback/
    │   │       ├── loading-skeleton.tsx
    │   │       ├── empty-state.tsx
    │   │       ├── error-state.tsx
    │   │       ├── status-badge.tsx
    │   │       ├── outdated-badge.tsx       # Stale >6h availability indicator (FR-AV-05)
    │   │       └── countdown-timer.tsx      # Live hold expiry countdown
    │   ├── hooks/
    │   │   ├── use-auth.ts
    │   │   ├── use-sse.ts              # EventSource hook for real-time availability updates
    │   │   ├── use-geolocation.ts      # Device location with explicit consent (FR-SR-03)
    │   │   └── use-debounce.ts
    │   └── providers/
    │       ├── app-providers.tsx
    │       ├── auth-provider.tsx
    │       └── toast-provider.tsx
    │
    └── features/                       # Feature-based frontend modules
        ├── auth/
        │   ├── api/                    # login, register, verifyOtp, refresh, profile hooks
        │   ├── components/             # LoginForm, RegisterForm, OtpVerificationForm
        │   ├── schemas/                # Zod validation schemas
        │   └── types/                  # Auth Request/Response DTO interfaces
        ├── search/
        │   ├── api/                    # useSearchCareUnitsQuery, useCareUnitDetailQuery
        │   ├── components/             # SearchBar, FilterSidebar, CareUnitCard, CareUnitMapView
        │   ├── schemas/
        │   └── types/
        ├── care-unit/
        │   ├── api/                    # Care unit CRUD, facility attachment, quick availability mutations
        │   ├── components/             # QuickAvailabilityBoard, CareUnitForm, FacilitySelector
        │   ├── schemas/
        │   └── types/
        ├── reservation/
        │   ├── api/                    # Create/cancel reservation, hospital inbox actions, SSE sync
        │   ├── components/             # ReservationForm, HoldCountdownBanner, StatusTimeline, PriorityBreakdownCard, HospitalInboxTable
        │   ├── schemas/
        │   └── types/
        ├── doctor/
        │   ├── api/
        │   ├── components/             # DoctorApplyForm, DoctorDashboardTable, SavedPatientPicker
        │   ├── schemas/
        │   └── types/
        ├── hospital/
        │   ├── api/
        │   ├── components/             # HospitalOnboardingForm, StaffManagerTable, HospitalProfileForm
        │   ├── schemas/
        │   └── types/
        ├── notification/
        │   ├── api/
        │   ├── components/             # NotificationBell, NotificationList
        │   └── types/
        └── admin/
            ├── api/
            ├── components/             # VerificationQueue, SystemConfigForm, FacilityCatalogManager, ReportsCharts, AuditLogTable
            ├── schemas/
            └── types/
```

---

## 5. Naming & Coding Conventions

| Layer / Artifact | Naming Convention | Example |
|---|---|---|
| Folders & files | `kebab-case` | `care-unit/`, `hold-expiry.processor.ts`, `api-client.ts` |
| Backend Controllers | `<Feature>Controller` | `ReservationController` (`reservation.controller.ts`) |
| Backend Services | `<Feature>Service` | `ReservationService` (`reservation.service.ts`) |
| Backend Repositories | `<Entity>Repository` | `ReservationRepository` (`reservation.repository.ts`) |
| Request DTOs | `<Action><Entity>Dto` | `CreateReservationDto` (`create-reservation.dto.ts`) |
| Response DTOs | `<Entity>ResponseDto` | `ReservationResponseDto` (`reservation.response.dto.ts`) |
| DB Models | `<Entity>Model` | `ReservationModel` (`reservation.model.ts`) |
| Mappers | `<Feature>Mapper` | `ReservationMapper` (`reservation.mapper.ts`) |
| BullMQ Processors | `<JobName>Processor` | `HoldExpiryProcessor` (`hold-expiry.processor.ts`) |
| Frontend Query Hooks | `use<Action><Resource>Query` / `Mutation` | `useSearchCareUnitsQuery`, `useCreateReservationMutation` |
| Frontend Components | `PascalCase` component, `kebab-case.tsx` file | `HoldCountdownBanner` in `hold-countdown-banner.tsx` |
| API Routes | Plural nouns, kebab-case, `/api/v1` prefix | `/api/v1/care-units`, `/api/v1/hospital/reservations` |

---

## 6. Key Cross-Cutting Flows Summary

1. **Bed Hold Concurrency (Backend):** `ReservationService.create()` calls `TransactionService.run()` -> calls `CareUnitRepository.lockForUpdate(unitId, tx)` (`SELECT ... FOR UPDATE`) -> recomputes `effective_available = max(available_beds - active_holds, 0)` -> inserts `HELD` or `REQUESTED` reservation + `ReservationEvent` + `AuditLog` -> commits -> enqueues BullMQ hold-expiry & notification jobs -> emits SSE availability update -> maps `ReservationModel` to `ReservationResponseDto`.
2. **Global Frontend Error & Success Flow:** `apiClient` unwraps `{ success: true, data, meta }` on `2xx`. On `!res.ok` or `success === false`, it throws `ApiError`. Form mutations catch `ApiError` and map `VALIDATION_ERROR` details via `mapValidationErrorsToForm()`; all other errors bubble to TanStack Query's global `MutationCache` / `QueryCache` handler to show a localized global error toast or trigger re-authentication on unrecoverable `401`.
