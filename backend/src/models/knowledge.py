"""Domain models for knowledge base entries.

Follows the standard API response shape: { data: T, meta?: {...} }.
"""

from __future__ import annotations

from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, Field

Category = Literal["faq", "policy", "service", "prep_instructions"]


class KnowledgeEntryCreate(BaseModel):
    category: Category
    question: str = Field(min_length=1, max_length=1000)
    answer: str = Field(min_length=1, max_length=5000)
    active: bool = True


class KnowledgeEntryUpdate(BaseModel):
    category: Category | None = None
    question: str | None = Field(default=None, min_length=1, max_length=1000)
    answer: str | None = Field(default=None, min_length=1, max_length=5000)
    active: bool | None = None


class KnowledgeEntryRecord(BaseModel):
    id: UUID
    category: Category
    question: str
    answer: str
    active: bool
    created_at: datetime
    updated_at: datetime


class PaginationMeta(BaseModel):
    total: int
    page: int
    page_size: int


class KnowledgeListResponse(BaseModel):
    data: list[KnowledgeEntryRecord]
    meta: PaginationMeta


class KnowledgeEntryResponse(BaseModel):
    data: KnowledgeEntryRecord
