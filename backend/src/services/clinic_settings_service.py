"""Service layer for clinic settings.

Orchestrates the repository. Methods are synchronous — callers wrap
in run_in_executor from async code.
"""

from __future__ import annotations

from uuid import UUID

from src.db.clinic_settings_repository import ClinicSettingsRepository
from src.models.clinic_settings import (
    ClinicSettingsData,
    ClinicSettingsRecord,
)
from src.telemetry.logging import get_logger

logger = get_logger("services.clinic_settings")


class ClinicSettingsService:

    def __init__(self) -> None:
        self._repo = ClinicSettingsRepository()

    def get_settings(self) -> ClinicSettingsRecord | None:
        return self._repo.get_default()

    def update_settings(
        self, settings_id: UUID, data: ClinicSettingsData
    ) -> ClinicSettingsRecord | None:
        record = self._repo.update(settings_id, data)
        if record:
            logger.info(
                "settings_updated",
                settings_id=str(record.id),
                clinic_name=record.clinic_name,
            )
        return record

    def build_prompt_context(self) -> str:
        """Build a formatted clinic info block for the AI system prompt.

        Replaces the hardcoded clinic information in the base prompt
        with dynamic data from settings.
        """
        record = self._repo.get_default()
        if not record:
            return ""

        s = record.settings
        g = s.general
        v = s.voice
        sched = s.scheduling

        lines = [
            "\n## Clinic information (from settings — always use these details)\n",
            f"**Name:** {g.clinic_name}",
            f"**Address:** {g.address}" if g.address else "",
            f"**Phone:** {g.phone}" if g.phone else "",
            f"**Parking:** Free parking in the building garage",
            "",
        ]

        # Hours
        lines.append("**Hours:**")
        for day_name in ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"]:
            dh = getattr(s.hours, day_name)
            label = day_name.capitalize()
            if dh.enabled and dh.open and dh.close:
                lines.append(f"- {label}: {dh.open} - {dh.close}")
            else:
                lines.append(f"- {label}: Closed")
        lines.append("")

        # Providers
        if s.providers:
            lines.append("**Providers:**")
            for p in s.providers:
                lines.append(f"- {p.name} — {p.specialty} ({p.days})")
            lines.append("")

        # Insurance
        if s.insurance:
            lines.append("**Insurance accepted:**")
            lines.append(", ".join(s.insurance))
            lines.append("(We accept most major dental plans. Payment plans available for uninsured patients.)")
            lines.append("")

        # Scheduling info
        lines.append("**Appointment info:**")
        lines.append(f"- New patient visits: {sched.new_patient_duration}")
        lines.append(f"- Returning patient visits: {sched.returning_patient_duration}")
        lines.append(f"- Minimum scheduling lead time: {sched.min_lead_time}")
        lines.append(f"- Can book up to {sched.max_advance_booking} in advance")
        lines.append("")

        return "\n".join(line for line in lines if line is not None)
