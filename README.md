# Care Now

Critical care bed reservation for ICU, CCU, NICU and PICU. Patients and doctors see live availability across hospitals and reserve a bed without calling around.

- `application/backend` — NestJS 11 REST API, Prisma 6, PostgreSQL
- `application/frontend_public` — Next.js 16 App Router, Tailwind v4, shadcn/ui, TanStack Query (public + requester + hospital console)
- `application/frontend_admin` — same stack (platform admin panel)
- `brain/` — project decisions, tasks and progress
- `docs/` — BRS and SRS (read-only reference)

## Prerequisites

- Node.js 22 and npm 10
- PostgreSQL 16 or newer running locally (this project was set up on PostgreSQL 17)
- A database named `carenow`

Create it once with pgAdmin, or from a terminal:

```bash
createdb carenow
```

## 1. Backend

```bash
cd application/backend
cp .env.example .env
```

Edit `application/backend/.env`:

```dotenv
NODE_ENV=development
PORT=3001
CORS_ORIGIN=http://localhost:3000,http://localhost:3002
DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@localhost:5432/carenow?schema=public
```

Generate two different JWT secrets:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Put the first value in `JWT_ACCESS_SECRET` and a second generated value in `JWT_REFRESH_SECRET`.

Then install, apply the schema and start:

```bash
npm install
npx prisma migrate deploy
npm run prisma:seed
npm run dev
```

Health check: <http://localhost:3001/api/v1/health>

For later schema changes, create a migration with `npm run prisma:migrate`.

## 2. Frontends

Two independent apps share the same API. In separate terminals:

```bash
cd application/frontend_public
cp .env.example .env.local
npm install
npm run dev
```

```bash
cd application/frontend_admin
cp .env.example .env.local
npm install
npm run dev
```

Open <http://localhost:3000> (public) and <http://localhost:3002/admin> (admin). `/` redirects to `/en` or `/bn` based on the browser language; the admin app redirects to `/en/admin`.

Each `.env.local` only needs:

```dotenv
NEXT_PUBLIC_API_BASE_URL=http://localhost:3001/api/v1
```

## Auth endpoints

All responses use the unified envelope described in `brain/ProjectStructure.md` §3.

| Method | Path | Auth | Purpose |
|---|---|---|---|
| POST | `/api/v1/auth/register` | public | Create an account and send a registration OTP |
| POST | `/api/v1/auth/otp/request` | public | Send an OTP for login, registration or password reset |
| POST | `/api/v1/auth/otp/verify` | public | Verify an OTP; returns tokens, a reset token, or the updated user |
| POST | `/api/v1/auth/login` | public | Log in with phone/email and password |
| POST | `/api/v1/auth/refresh` | public | Rotate a refresh token |
| POST | `/api/v1/auth/logout` | public | Revoke a refresh token |
| POST | `/api/v1/auth/password/reset` | public | Set a new password using the reset token |
| GET | `/api/v1/auth/me` | bearer | Read the current profile |
| PATCH | `/api/v1/auth/me` | bearer | Update name or preferred locale |
| POST | `/api/v1/auth/me/contact` | bearer | Request an OTP for a new phone/email |

SMS and email delivery are not wired yet. Outside production the OTP response includes `devCode`, and the code is also written to the backend log. Use it during development.

## Scripts

| Folder | Command | Purpose |
|---|---|---|
| backend | `npm run dev` | API with hot reload |
| backend | `npm run build` | Compile to `dist/` |
| backend | `npm run start:prod` | Run the compiled API |
| backend | `npm run prisma:migrate` | Create and apply a migration |
| backend | `npm run prisma:seed` | Seed default system configuration |
| backend | `npm run prisma:studio` | Browse data |
| frontend_public | `npm run dev` | Next.js dev server (port 3000) |
| frontend_public | `npm run build` | Production build |
| frontend_public | `npm start` | Serve the production build |
| frontend_admin | `npm run dev` | Next.js dev server (port 3002) |
| frontend_admin | `npm run build` | Production build |
| frontend_admin | `npm start` | Serve the production build |

## Project status

Tasks and progress live in `brain/TaskList.md` and `brain/Progress.md`. Phase 1 excludes Docker, Redis, queues, WebSocket and automated tests.
