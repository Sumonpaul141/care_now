# Application

| Folder | Stack | Status |
|---|---|---|
| `backend/` | NestJS, Prisma, PostgreSQL | Schema, envelope, auth done |
| `frontend_public/` | Next.js 16, Tailwind v4, shadcn/ui, TanStack Query | Public + requester + hospital console |
| `frontend_admin/` | Next.js 16, Tailwind v4, shadcn/ui, TanStack Query | Platform admin panel |

Full setup, including JWT secrets and auth endpoints, is in the repository root [`README.md`](../README.md).

## Requirements

- Node.js 22, npm 10
- PostgreSQL 16+ running locally

## Backend — `application/backend`

```bash
cd application/backend
cp .env.example .env          # set DATABASE_URL + two JWT secrets
createdb carenow              # once PostgreSQL is running
npm install
npx prisma migrate deploy     # apply the committed init migration
npm run prisma:seed           # default system config values
npm run dev                   # http://localhost:3001/api/v1/health
```

The schema has 16 tables plus raw-SQL integrity rules (CHECK constraints,
one-active-reservation partial index, append-only audit-log trigger).

## Frontends

Two independent Next.js apps share the same API but no code.

### Public — `application/frontend_public`

```bash
cd application/frontend_public
cp .env.example .env.local
npm install
npm run dev                   # http://localhost:3000
```

### Admin — `application/frontend_admin`

```bash
cd application/frontend_admin
cp .env.example .env.local
npm install
npm run dev                   # http://localhost:3002
```

`/` redirects to `/en` or `/bn` from the browser's `Accept-Language`; in the admin app it redirects to `/en/admin`.

## Scripts

| Folder | Script | Purpose |
|---|---|---|
| backend | `npm run dev` | Watch mode |
| backend | `npm run build` | Compile to `dist/` |
| backend | `npm run start:prod` | Run the build |
| backend | `npm run prisma:migrate` | Create and apply a migration |
| backend | `npm run prisma:seed` | Seed default system configs |
| backend | `npm run prisma:studio` | Browse data |
| frontend_public | `npm run dev` | Dev server with hot reload (port 3000) |
| frontend_public | `npm run build` | Production build |
| frontend_public | `npm start` | Serve the production build |
| frontend_admin | `npm run dev` | Dev server with hot reload (port 3002) |
| frontend_admin | `npm run build` | Production build |
| frontend_admin | `npm start` | Serve the production build |

## Not set up yet

No test or lint setup in either app. Both are deferred (`brain/Architecture.md` §7).
