"""Repository for clinic settings.

All Supabase SDK calls are contained here (adapter/isolation boundary).
Methods are synchronous — callers wrap in run_in_executor.
"""

from __future__ import annotations

from uuid import UUID

from src.db.supabase_client import get_supabase
from src.models.clinic_settings import (
    ClinicSettingsData,
    ClinicSettingsRecord,
)
from src.telemetry.logging import get_logger

logger = get_logger("db.clinic_settings_repository")


class ClinicSettingsRepository:

    def __init__(self) -> None:
        self._db = get_supabase()

    def get_default(self) -> ClinicSettingsRecord | None:
        """Fetch the first (default) clinic settings row.

        In single-clinic mode there's only one row. Multi-clinic will
        filter by clinic_id when auth/tenancy is added.
        """
        result = (
            self._db.table("clinic_settings")
            .select("*")
            .limit(1)
            .execute()
        )
        if not result.data:
            return None

        row = result.data[0]
        return ClinicSettingsRecord(
            id=row["id"],
            clinic_name=row["clinic_name"],
            settings=ClinicSettingsData(**row["settings"]),
            created_at=row["created_at"],
            updated_at=row["updated_at"],
        )

    def update(
        self, settings_id: UUID, data: ClinicSettingsData
    ) -> ClinicSettingsRecord | None:
        result = (
            self._db.table("clinic_settings")
            .update({
                "clinic_name": data.general.clinic_name,
                "settings": data.model_dump(),
                "updated_at": "now()",
            })
            .eq("id", str(settings_id))
            .execute()
        )
        if not result.data:
            return None

        row = result.data[0]
        return ClinicSettingsRecord(
            id=row["id"],
            clinic_name=row["clinic_name"],
            settings=ClinicSettingsData(**row["settings"]),
            created_at=row["created_at"],
            updated_at=row["updated_at"],
        )
