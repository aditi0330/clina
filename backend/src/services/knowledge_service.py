"""Service layer for knowledge base management.

Orchestrates the repository. Methods are synchronous — callers wrap
in run_in_executor from async code.
"""

from __future__ import annotations

from uuid import UUID

from src.db.knowledge_repository import KnowledgeRepository
from src.models.knowledge import (
    KnowledgeEntryCreate,
    KnowledgeEntryRecord,
    KnowledgeEntryUpdate,
)
from src.telemetry.logging import get_logger

logger = get_logger("services.knowledge")


class KnowledgeService:

    def __init__(self) -> None:
        self._repo = KnowledgeRepository()

    def create_entry(self, data: KnowledgeEntryCreate) -> KnowledgeEntryRecord:
        record = self._repo.create(data)
        logger.info(
            "kb_entry_created",
            entry_id=str(record.id),
            category=record.category,
        )
        return record

    def get_entry(self, entry_id: UUID) -> KnowledgeEntryRecord | None:
        return self._repo.get(entry_id)

    def update_entry(
        self, entry_id: UUID, data: KnowledgeEntryUpdate
    ) -> KnowledgeEntryRecord | None:
        record = self._repo.update(entry_id, data)
        if record:
            logger.info(
                "kb_entry_updated",
                entry_id=str(record.id),
                category=record.category,
            )
        return record

    def delete_entry(self, entry_id: UUID) -> bool:
        deleted = self._repo.delete(entry_id)
        if deleted:
            logger.info("kb_entry_deleted", entry_id=str(entry_id))
        return deleted

    def list_entries(
        self,
        page: int = 1,
        page_size: int = 50,
        category: str | None = None,
        search: str | None = None,
    ) -> tuple[list[KnowledgeEntryRecord], int]:
        return self._repo.list(
            page=page,
            page_size=page_size,
            category=category,
            search=search,
        )

    def get_active_entries(self) -> list[KnowledgeEntryRecord]:
        """Return all active entries for AI system prompt injection."""
        return self._repo.list_active()

    def build_prompt_context(self) -> str:
        """Build a formatted knowledge base block for the AI system prompt.

        Groups entries by category and formats them as Q&A pairs.
        Returns an empty string if no active entries exist.
        """
        entries = self.get_active_entries()
        if not entries:
            return ""

        grouped: dict[str, list[KnowledgeEntryRecord]] = {}
        for entry in entries:
            grouped.setdefault(entry.category, []).append(entry)

        category_labels = {
            "faq": "Frequently Asked Questions",
            "policy": "Clinic Policies",
            "service": "Services & Procedures",
            "prep_instructions": "Patient Preparation Instructions",
        }

        lines = ["\n## Knowledge Base — Use this to answer patient questions accurately\n"]
        for cat, cat_entries in grouped.items():
            label = category_labels.get(cat, cat)
            lines.append(f"### {label}\n")
            for e in cat_entries:
                lines.append(f"**Q: {e.question}**")
                lines.append(f"A: {e.answer}\n")

        return "\n".join(lines)
