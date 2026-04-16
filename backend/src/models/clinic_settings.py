"""Domain models for clinic settings.

Uses a structured JSONB approach — one row per clinic with typed
sub-sections for each settings tab.
"""

from __future__ import annotations

from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, Field


# ── Sub-sections matching the dashboard tabs ──

class GeneralSettings(BaseModel):
    clinic_name: str = "Bright Smile Dental"
    specialty: str = "Dental"
    phone: str = ""
    timezone: str = "America/Chicago"
    address: str = ""


class Provider(BaseModel):
    name: str
    specialty: str
    days: str


class DayHours(BaseModel):
    open: str = ""
    close: str = ""
    enabled: bool = False


class HoursSettings(BaseModel):
    monday: DayHours = DayHours(open="8:00 AM", close="5:00 PM", enabled=True)
    tuesday: DayHours = DayHours(open="8:00 AM", close="5:00 PM", enabled=True)
    wednesday: DayHours = DayHours(open="8:00 AM", close="5:00 PM", enabled=True)
    thursday: DayHours = DayHours(open="8:00 AM", close="5:00 PM", enabled=True)
    friday: DayHours = DayHours(open="8:00 AM", close="5:00 PM", enabled=True)
    saturday: DayHours = DayHours(open="9:00 AM", close="1:00 PM", enabled=True)
    sunday: DayHours = DayHours()


class VoiceSettings(BaseModel):
    voice_name: str = "Jessica (Female, Warm)"
    greeting: str = "Thank you for calling. How can I help you today?"
    after_hours_message: str = "We are currently closed. I can help you schedule an appointment or take a message."
    language: str = "English"


class SchedulingSettings(BaseModel):
    new_patient_duration: str = "60 minutes"
    returning_patient_duration: str = "30 minutes"
    min_lead_time: str = "2 hours"
    max_advance_booking: str = "12 weeks"
    buffer_time: str = "10 minutes"


# ── Aggregate settings object ──

class ClinicSettingsData(BaseModel):
    general: GeneralSettings = Field(default_factory=GeneralSettings)
    providers: list[Provider] = Field(default_factory=list)
    hours: HoursSettings = Field(default_factory=HoursSettings)
    insurance: list[str] = Field(default_factory=list)
    voice: VoiceSettings = Field(default_factory=VoiceSettings)
    scheduling: SchedulingSettings = Field(default_factory=SchedulingSettings)


# ── DB record ──

class ClinicSettingsRecord(BaseModel):
    id: UUID
    clinic_name: str
    settings: ClinicSettingsData
    created_at: datetime
    updated_at: datetime


# ── API response ──

class ClinicSettingsResponse(BaseModel):
    data: ClinicSettingsRecord
