"""Service layer for call lifecycle and transcript persistence.

Orchestrates the repository and handles intent/outcome detection.
Methods are synchronous — callers wrap in run_in_executor.
"""

from __future__ import annotations

from datetime import datetime, timezone
from uuid import UUID

from src.db.call_repository import CallRepository
from src.models.call import (
    CallCreate,
    CallDetail,
    CallRecord,
    TranscriptSegmentCreate,
)
from src.telemetry.logging import get_logger

logger = get_logger("services.call")


# ── Intent detection (keyword matching) ──

_INTENT_KEYWORDS: list[tuple[str, list[str]]] = [
    ("Schedule appointment", ["schedule", "book", "appointment", "available", "opening"]),
    ("Cancel appointment", ["cancel", "cancellation"]),
    ("Reschedule appointment", ["reschedule", "move", "change my appointment"]),
    ("Insurance question", ["insurance", "coverage", "plan", "accept", "in-network"]),
    ("Urgent / pain", ["pain", "emergency", "hurt", "ache", "swollen", "bleeding", "urgent"]),
    ("Office hours", ["hours", "open", "close", "when are you"]),
    ("Location / directions", ["where", "location", "address", "directions", "parking"]),
    ("Services offered", ["services", "procedures", "whitening", "cleaning", "braces", "invisalign"]),
    ("Provider info", ["doctor", "dentist", "dr.", "provider", "who"]),
    ("New patient", ["new patient", "first visit", "first time", "never been"]),
]


def _detect_intent(messages: list[dict]) -> str | None:
    user_text = " ".join(
        m["content"].lower() for m in messages if m.get("role") == "user"
    )
    for intent, keywords in _INTENT_KEYWORDS:
        if any(kw in user_text for kw in keywords):
            return intent
    return "General inquiry" if user_text.strip() else None


def _detect_outcome(messages: list[dict], duration_sec: int) -> str:
    assistant_text = " ".join(
        m["content"].lower() for m in messages if m.get("role") == "assistant"
    )
    if any(phrase in assistant_text for phrase in ["transfer", "connect you", "let me get"]):
        return "escalated"
    if duration_sec < 10:
        return "abandoned"
    return "resolved"


class CallService:

    def __init__(self) -> None:
        self._repo = CallRepository()
        self._seq = 0
        self._start_time: datetime | None = None

    def start_call(self, correlation_id: str) -> CallRecord:
        self._start_time = datetime.now(timezone.utc)
        self._seq = 0
        record = self._repo.create_call(
            CallCreate(correlation_id=correlation_id)
        )
        logger.info("call_created", call_id=str(record.id), correlation_id=correlation_id)
        return record

    def add_turn(
        self,
        call_id: UUID,
        role: str,
        content: str,
        latency_ms: int | None = None,
    ) -> None:
        self._seq += 1
        self._repo.add_segment(
            TranscriptSegmentCreate(
                call_id=call_id,
                role=role,
                content=content,
                latency_ms=latency_ms,
                seq=self._seq,
            )
        )

    def end_call(self, call_id: UUID, messages: list[dict]) -> None:
        now = datetime.now(timezone.utc)
        duration_sec = 0
        if self._start_time:
            duration_sec = int((now - self._start_time).total_seconds())

        intent = _detect_intent(messages)
        outcome = _detect_outcome(messages, duration_sec)

        self._repo.update_call_end(
            call_id=call_id,
            ended_at=now,
            duration_sec=duration_sec,
            intent=intent,
            outcome=outcome,
        )
        logger.info(
            "call_ended",
            call_id=str(call_id),
            duration_sec=duration_sec,
            intent=intent,
            outcome=outcome,
        )

    def list_calls(
        self,
        page: int = 1,
        page_size: int = 20,
        outcome: str | None = None,
        search: str | None = None,
        is_emergency: bool | None = None,
    ) -> tuple[list[CallRecord], int]:
        return self._repo.list_calls(page, page_size, outcome, search, is_emergency)

    def get_call(self, call_id: UUID) -> CallDetail | None:
        return self._repo.get_call(call_id)

    def flag_emergency(self, call_id: UUID, severity: str) -> None:
        self._repo.flag_emergency(call_id, severity)
        logger.warning(
            "call_flagged_emergency",
            call_id=str(call_id),
            severity=severity,
        )
