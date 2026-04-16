"""Repository for call records and transcript segments.

All Supabase SDK calls are contained here (adapter/isolation boundary).
Methods are synchronous — callers wrap in run_in_executor.
"""

from __future__ import annotations

from datetime import datetime
from uuid import UUID

from src.db.supabase_client import get_supabase
from src.models.call import (
    CallCreate,
    CallDetail,
    CallRecord,
    TranscriptSegmentCreate,
    TranscriptSegmentRecord,
)


class CallRepository:

    def __init__(self) -> None:
        self._db = get_supabase()

    def create_call(self, data: CallCreate) -> CallRecord:
        result = (
            self._db.table("calls")
            .insert(data.model_dump())
            .execute()
        )
        return CallRecord(**result.data[0])

    def update_call_end(
        self,
        call_id: UUID,
        ended_at: datetime,
        duration_sec: int,
        intent: str | None,
        outcome: str,
    ) -> None:
        (
            self._db.table("calls")
            .update({
                "ended_at": ended_at.isoformat(),
                "duration_sec": duration_sec,
                "intent": intent,
                "outcome": outcome,
            })
            .eq("id", str(call_id))
            .execute()
        )

    def flag_emergency(
        self, call_id: UUID, severity: str
    ) -> None:
        (
            self._db.table("calls")
            .update({
                "is_emergency": True,
                "emergency_severity": severity,
            })
            .eq("id", str(call_id))
            .execute()
        )

    def add_segment(self, data: TranscriptSegmentCreate) -> None:
        row = data.model_dump()
        row["call_id"] = str(row["call_id"])
        self._db.table("transcript_segments").insert(row).execute()

    def get_call(self, call_id: UUID) -> CallDetail | None:
        call_result = (
            self._db.table("calls")
            .select("*")
            .eq("id", str(call_id))
            .execute()
        )
        if not call_result.data:
            return None

        segments_result = (
            self._db.table("transcript_segments")
            .select("*")
            .eq("call_id", str(call_id))
            .order("seq")
            .execute()
        )

        segments = [TranscriptSegmentRecord(**s) for s in segments_result.data]
        return CallDetail(**call_result.data[0], segments=segments)

    def list_calls(
        self,
        page: int = 1,
        page_size: int = 20,
        outcome: str | None = None,
        search: str | None = None,
        is_emergency: bool | None = None,
    ) -> tuple[list[CallRecord], int]:
        query = (
            self._db.table("calls")
            .select("*", count="exact")
            .order("started_at", desc=True)
        )

        if outcome:
            query = query.eq("outcome", outcome)

        if is_emergency is not None:
            query = query.eq("is_emergency", is_emergency)

        if search:
            # Search across caller_name, caller_phone, and intent
            query = query.or_(
                f"caller_name.ilike.%{search}%,"
                f"caller_phone.ilike.%{search}%,"
                f"intent.ilike.%{search}%"
            )

        offset = (page - 1) * page_size
        query = query.range(offset, offset + page_size - 1)

        result = query.execute()
        total = result.count if result.count is not None else len(result.data)
        calls = [CallRecord(**row) for row in result.data]
        return calls, total
