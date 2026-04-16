"""Domain models for call records and transcript segments."""

from __future__ import annotations

from datetime import datetime
from uuid import UUID

from pydantic import BaseModel


# ── Create models (input) ──

class CallCreate(BaseModel):
    correlation_id: str
    direction: str = "inbound"
    caller_phone: str | None = None


class TranscriptSegmentCreate(BaseModel):
    call_id: UUID
    role: str          # "user" | "assistant" | "system"
    content: str
    latency_ms: int | None = None
    seq: int


# ── Record models (DB rows) ──

class CallRecord(BaseModel):
    id: UUID
    caller_phone: str | None = None
    caller_name: str | None = None
    direction: str
    intent: str | None = None
    outcome: str
    duration_sec: int | None = None
    started_at: datetime
    ended_at: datetime | None = None
    correlation_id: str
    is_emergency: bool = False
    emergency_severity: str | None = None
    created_at: datetime


class TranscriptSegmentRecord(BaseModel):
    id: UUID
    call_id: UUID
    role: str
    content: str
    latency_ms: int | None = None
    seq: int
    created_at: datetime


class CallDetail(CallRecord):
    segments: list[TranscriptSegmentRecord] = []


# ── API response wrappers ──

class PaginationMeta(BaseModel):
    total: int
    page: int
    page_size: int


class CallListResponse(BaseModel):
    data: list[CallRecord]
    meta: PaginationMeta


class CallDetailResponse(BaseModel):
    data: CallDetail
