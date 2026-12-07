# care_now — Agent Guide

Critical Care Unit (ICU / CCU / NICU / PICU) reservation system.
Code lives in `application/` (`backend/` NestJS, `frontend_public/` + `frontend_admin/` Next.js). Docs live in `brain/` and `docs/`.

## Session start

1. Read this file.
2. Read `brain/Progress.md` → **Current Focus** only.

Do not preload anything else. Load more only when the task needs it.

## Load on demand

| Need | Read |
|---|---|
| Next task, task status | `brain/TaskList.md` (grep the task ID) |
| A settled or open decision | `brain/Decisions.md` (grep the decision ID) |
| Where a file or module goes | `brain/ProjectStructure.md` — the matching section only |
| API request/response shape | `brain/ProjectStructure.md` §3 |
| System design, data flow | `brain/Architecture.md` — the matching section only |
| Why a business rule exists (`BR-*`, `BRQ-*`) | `grep` in `docs/CareNowBRS.md` |
| Find or create a requirement (`FR-*`, `NFR-*`, `DR-*`) | `grep` in `docs/CareNowSRS.md` |

## Rules

- `docs/` is read-only. Never edit the BRS or SRS unless explicitly asked.
- Anything marked **settled** in `Decisions.md` is final. Do not re-propose it.
- Starting work: mark the task `[/]` in `TaskList.md`. Finishing: mark `[x]` and add one line to the Progress log.
- New bug, debt, or idea: add a task line to `TaskList.md` immediately.
- Do not add infrastructure (Docker, Redis, queues, workers, WebSocket, PostGIS) without asking. See Architecture §7.
- Do not create test files or test config. Tests are deferred (Architecture §7).
- All app code stays under `application/`. Backend: Controller → Service → Repository, with request DTOs, DB models, response DTOs, and mappers per feature module.
- Every REST response uses the unified envelope in `ProjectStructure.md` §3.
- Keep brain files short. One fact, one place. No copied status tables.
