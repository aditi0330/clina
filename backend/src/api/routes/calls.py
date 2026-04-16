"""REST API routes for call records and transcripts."""

from __future__ import annotations

import asyncio
from uuid import UUID

from fastapi import APIRouter, HTTPException, Query

from src.models.call import CallDetailResponse, CallListResponse, PaginationMeta
from src.services.call_service import CallService

router = APIRouter(prefix="/calls", tags=["calls"])


@router.get("/", response_model=CallListResponse)
async def list_calls(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    outcome: str | None = Query(None),
    search: str | None = Query(None),
    is_emergency: bool | None = Query(None),
) -> CallListResponse:
    service = CallService()
    loop = asyncio.get_event_loop()
    calls, total = await loop.run_in_executor(
        None, service.list_calls, page, page_size, outcome, search, is_emergency
    )
    return CallListResponse(
        data=calls,
        meta=PaginationMeta(total=total, page=page, page_size=page_size),
    )


@router.get("/{call_id}", response_model=CallDetailResponse)
async def get_call(call_id: UUID) -> CallDetailResponse:
    service = CallService()
    loop = asyncio.get_event_loop()
    detail = await loop.run_in_executor(None, service.get_call, call_id)
    if not detail:
        raise HTTPException(status_code=404, detail="Call not found")
    return CallDetailResponse(data=detail)
