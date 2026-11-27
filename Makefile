.PHONY: install dev start seed test lint format check

install: ## Install backend and frontend dependencies
	cd backend && uv sync
	cd frontend && npm ci

dev: ## Run API (:8000) and Vite dev server (:5173) with reload
	trap 'kill 0' EXIT; \
	(cd backend && uv run uvicorn --factory app.main:create_app --reload --port 8000) & \
	(cd frontend && npm run dev) & \
	wait

start: ## Build the frontend and serve app + API on :8000
	cd frontend && npm run build
	cd backend && uv run uvicorn --factory app.main:create_app --host 0.0.0.0 --port 8000

seed: ## Add sample todos to an empty database
	cd backend && uv run python -m app.seed

test: ## Run all tests
	cd backend && uv run pytest
	cd frontend && npm test

lint: ## Lint and type-check everything
	cd backend && uv run ruff check . && uv run ruff format --check . && uv run ty check
	cd frontend && npm run typecheck

format: ## Auto-format the backend
	cd backend && uv run ruff check --fix . && uv run ruff format .

check: lint test ## Everything CI runs
