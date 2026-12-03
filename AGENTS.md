# AGENTS.md

A small todo app used to test the agent harness.

- `backend/`: Python 3.12+, FastAPI, SQLite (stdlib `sqlite3`), managed with uv
- `frontend/`: TypeScript, React, Vite, tested with Vitest + Testing Library

## Environment

Work inside the dev container defined in `.devcontainer/`. It provides
Python 3.12, uv, Node 24 and make, so don't install other tools or
runtime versions. If a tool is missing, say so instead of working around
it. Run `make install` first in a fresh container.

## Commands (from the repo root)

| What | Command |
|---|---|
| Install dependencies | `make install` |
| Run all checks (what CI runs) | `make check` |
| Tests only | `make test` |
| Lint + type-check only | `make lint` |
| Fix formatting (backend) | `make format` |
| Start the app on http://localhost:8000 | `make start` |
| Add sample data | `make seed` |

`make start` builds the frontend and serves it together with the API on
port 8000. The database is `backend/data/todos.db` (override with `TODO_DB`).

## API

- `GET /api/health`
- `GET /api/todos`
- `POST /api/todos` `{"title": "..."}`
- `PATCH /api/todos/{id}` `{"title"?: "...", "done"?: true}`
- `DELETE /api/todos/{id}`
- `DELETE /api/todos/completed` (deletes all done todos, returns `{"deleted": n}`)

## Rules

- Run `make check` before you commit. It must pass.
- Add or update tests for every behavior change, in `backend/tests/` or
  next to the component in `frontend/src/`.
- Don't change `.github/workflows/` or `.devcontainer/`.
