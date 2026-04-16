"""Repository for knowledge base entries.

All Supabase SDK calls are contained here (adapter/isolation boundary).
Methods are synchronous — callers wrap in run_in_executor.
"""

from __future__ import annotations

from uuid import UUID

from src.db.supabase_client import get_supabase
from src.models.knowledge import (
    KnowledgeEntryCreate,
    KnowledgeEntryRecord,
    KnowledgeEntryUpdate,
)
from src.telemetry.logging import get_logger

logger = get_logger("db.knowledge_repository")


class KnowledgeRepository:

    def __init__(self) -> None:
        self._db = get_supabase()

    def create(self, data: KnowledgeEntryCreate) -> KnowledgeEntryRecord:
        result = (
            self._db.table("knowledge_entries")
            .insert(data.model_dump())
            .execute()
        )
        return KnowledgeEntryRecord(**result.data[0])

    def get(self, entry_id: UUID) -> KnowledgeEntryRecord | None:
        result = (
            self._db.table("knowledge_entries")
            .select("*")
            .eq("id", str(entry_id))
            .execute()
        )
        if not result.data:
            return None
        return KnowledgeEntryRecord(**result.data[0])

    def update(
        self, entry_id: UUID, data: KnowledgeEntryUpdate
    ) -> KnowledgeEntryRecord | None:
        # Only include fields that were explicitly set
        updates = data.model_dump(exclude_none=True)
        if not updates:
            return self.get(entry_id)

        # Always bump updated_at
        updates["updated_at"] = "now()"

        result = (
            self._db.table("knowledge_entries")
            .update(updates)
            .eq("id", str(entry_id))
            .execute()
        )
        if not result.data:
            return None
        return KnowledgeEntryRecord(**result.data[0])

    def delete(self, entry_id: UUID) -> bool:
        result = (
            self._db.table("knowledge_entries")
            .delete()
            .eq("id", str(entry_id))
            .execute()
        )
        return len(result.data) > 0

    def list(
        self,
        page: int = 1,
        page_size: int = 50,
        category: str | None = None,
        search: str | None = None,
        active_only: bool = False,
    ) -> tuple[list[KnowledgeEntryRecord], int]:
        query = (
            self._db.table("knowledge_entries")
            .select("*", count="exact")
            .order("updated_at", desc=True)
        )

        if category:
            query = query.eq("category", category)

        if active_only:
            query = query.eq("active", True)

        if search:
            query = query.or_(
                f"question.ilike.%{search}%,"
                f"answer.ilike.%{search}%"
            )

        offset = (page - 1) * page_size
        query = query.range(offset, offset + page_size - 1)

        result = query.execute()
        total = result.count if result.count is not None else len(result.data)
        entries = [KnowledgeEntryRecord(**row) for row in result.data]
        return entries, total

    def list_active(self) -> list[KnowledgeEntryRecord]:
        """Fetch all active entries for injection into the AI system prompt.

        No pagination — the full active set is expected to be small enough
        to fit in a single prompt (typically <100 entries).
        """
        result = (
            self._db.table("knowledge_entries")
            .select("*")
            .eq("active", True)
            .order("category")
            .order("question")
            .execute()
        )
        return [KnowledgeEntryRecord(**row) for row in result.data]
