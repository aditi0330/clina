.PHONY: dev dev-backend dev-dashboard test lint migrate seed clean

# ── Development ─────────────────────────────────────────────
dev:
	docker compose up -d
	@echo "LiveKit running on ws://localhost:7880"
	@echo "Run 'make dev-backend' and 'make dev-dashboard' in separate terminals"

dev-backend:
	cd backend && uv run uvicorn src.api.app:create_app --factory --reload --host 0.0.0.0 --port 8000

dev-dashboard:
	cd dashboard && npm run dev

dev-bot:
	cd backend && uv run python -m src.voice.bot

# ── Database ────────────────────────────────────────────────
migrate:
	cd packages/supabase && supabase db push

seed:
	cd backend && uv run python ../scripts/seed-demo-clinic.py

# ── Testing ─────────────────────────────────────────────────
test:
	cd backend && uv run pytest tests/ -v

test-api:
	cd backend && uv run pytest tests/test_api/ -v

# ── Linting ─────────────────────────────────────────────────
lint:
	cd backend && uv run ruff check src/ tests/
	cd dashboard && npm run lint

# ── Cleanup ─────────────────────────────────────────────────
clean:
	docker compose down -v
	rm -rf backend/.venv dashboard/node_modules dashboard/.next
