"""Supabase client singleton.

Uses the service_role_key to bypass RLS during development.
All calls are synchronous — wrap in run_in_executor from async code.
"""

from __future__ import annotations

from supabase import Client, create_client

from src.config import settings

_client: Client | None = None


def get_supabase() -> Client:
    global _client
    if _client is None:
        if not settings.supabase_url or not settings.supabase_service_role_key:
            raise RuntimeError(
                "SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set in .env"
            )
        _client = create_client(settings.supabase_url, settings.supabase_service_role_key)
    return _client
