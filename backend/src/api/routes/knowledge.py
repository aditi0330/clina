"""REST API routes for knowledge base CRUD.

Endpoints:
  GET    /api/v1/knowledge-base          — list entries (paginated, filterable)
  POST   /api/v1/knowledge-base          — create entry
  GET    /api/v1/knowledge-base/{id}     — get single entry
  PATCH  /api/v1/knowledge-base/{id}     — update entry
  DELETE /api/v1/knowledge-base/{id}     — delete entry
"""

from __future__ import annotations

import asyncio
from uuid import UUID

from fastapi import APIRouter, HTTPException, Query

from src.models.knowledge import (
    KnowledgeEntryCreate,
    KnowledgeEntryResponse,
    KnowledgeEntryUpdate,
    KnowledgeListResponse,
    PaginationMeta,
)
from src.services.knowledge_service import KnowledgeService

router = APIRouter(prefix="/knowledge-base", tags=["knowledge-base"])


@router.get("/", response_model=KnowledgeListResponse)
async def list_entries(
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=100),
    category: str | None = Query(None),
    search: str | None = Query(None),
) -> KnowledgeListResponse:
    service = KnowledgeService()
    loop = asyncio.get_event_loop()
    entries, total = await loop.run_in_executor(
        None, service.list_entries, page, page_size, category, search
    )
    return KnowledgeListResponse(
        data=entries,
        meta=PaginationMeta(total=total, page=page, page_size=page_size),
    )


@router.post("/", response_model=KnowledgeEntryResponse, status_code=201)
async def create_entry(body: KnowledgeEntryCreate) -> KnowledgeEntryResponse:
    service = KnowledgeService()
    loop = asyncio.get_event_loop()
    record = await loop.run_in_executor(None, service.create_entry, body)
    return KnowledgeEntryResponse(data=record)


@router.get("/{entry_id}", response_model=KnowledgeEntryResponse)
async def get_entry(entry_id: UUID) -> KnowledgeEntryResponse:
    service = KnowledgeService()
    loop = asyncio.get_event_loop()
    record = await loop.run_in_executor(None, service.get_entry, entry_id)
    if not record:
        raise HTTPException(status_code=404, detail="Knowledge entry not found")
    return KnowledgeEntryResponse(data=record)


@router.patch("/{entry_id}", response_model=KnowledgeEntryResponse)
async def update_entry(
    entry_id: UUID, body: KnowledgeEntryUpdate
) -> KnowledgeEntryResponse:
    service = KnowledgeService()
    loop = asyncio.get_event_loop()
    record = await loop.run_in_executor(
        None, service.update_entry, entry_id, body
    )
    if not record:
        raise HTTPException(status_code=404, detail="Knowledge entry not found")
    return KnowledgeEntryResponse(data=record)


@router.delete("/{entry_id}", status_code=204)
async def delete_entry(entry_id: UUID) -> None:
    service = KnowledgeService()
    loop = asyncio.get_event_loop()
    deleted = await loop.run_in_executor(None, service.delete_entry, entry_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Knowledge entry not found")
