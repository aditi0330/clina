"""REST API routes for clinic settings.

Endpoints:
  GET   /api/v1/settings   — get current clinic settings
  PATCH /api/v1/settings   — update clinic settings
"""

from __future__ import annotations

import asyncio

from fastapi import APIRouter, HTTPException

from src.models.clinic_settings import (
    ClinicSettingsData,
    ClinicSettingsResponse,
)
from src.services.clinic_settings_service import ClinicSettingsService

router = APIRouter(prefix="/settings", tags=["settings"])


@router.get("/", response_model=ClinicSettingsResponse)
async def get_settings() -> ClinicSettingsResponse:
    service = ClinicSettingsService()
    loop = asyncio.get_event_loop()
    record = await loop.run_in_executor(None, service.get_settings)
    if not record:
        raise HTTPException(status_code=404, detail="No clinic settings found")
    return ClinicSettingsResponse(data=record)


@router.patch("/", response_model=ClinicSettingsResponse)
async def update_settings(body: ClinicSettingsData) -> ClinicSettingsResponse:
    service = ClinicSettingsService()
    loop = asyncio.get_event_loop()

    # Get current settings to find the ID
    current = await loop.run_in_executor(None, service.get_settings)
    if not current:
        raise HTTPException(status_code=404, detail="No clinic settings found")

    record = await loop.run_in_executor(
        None, service.update_settings, current.id, body
    )
    if not record:
        raise HTTPException(status_code=500, detail="Failed to update settings")
    return ClinicSettingsResponse(data=record)
