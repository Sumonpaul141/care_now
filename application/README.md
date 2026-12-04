# Application

| Folder | Stack | Status |
|---|---|---|
| `backend/` | NestJS, Prisma, PostgreSQL | Schema, envelope, auth done |
| `frontend/` | Next.js 16, Tailwind v4, shadcn/ui, TanStack Query | Scaffolded |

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

## Frontend — `application/frontend`

```bash
cd application/frontend
cp .env.example .env.local
npm install
npm run dev                   # http://localhost:3000
```

`/` redirects to `/en` or `/bn` from the browser's `Accept-Language`. Both locales are static.

## Scripts

| Folder | Script | Purpose |
|---|---|---|
| backend | `npm run dev` | Watch mode |
| backend | `npm run build` | Compile to `dist/` |
| backend | `npm run start:prod` | Run the build |
| backend | `npm run prisma:migrate` | Create and apply a migration |
| backend | `npm run prisma:seed` | Seed default system configs |
| backend | `npm run prisma:studio` | Browse data |
| frontend | `npm run dev` | Dev server with hot reload |
| frontend | `npm run build` | Production build |
| frontend | `npm start` | Serve the production build |

## Not set up yet

No test or lint setup in either app. Both are deferred (`brain/Architecture.md` §7).
