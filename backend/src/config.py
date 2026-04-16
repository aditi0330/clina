from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    # Supabase
    supabase_url: str = "http://localhost:54321"
    supabase_anon_key: str = ""
    supabase_service_role_key: str = ""

    # LiveKit
    livekit_url: str = "ws://localhost:7880"
    livekit_api_key: str = "devkey"
    livekit_api_secret: str = "secret"

    # Deepgram (STT)
    deepgram_api_key: str = ""

    # Anthropic (LLM)
    anthropic_api_key: str = ""

    # ElevenLabs (STT + TTS)
    elevenlabs_api_key: str = ""

    # Cartesia (TTS) — legacy
    cartesia_api_key: str = ""

    # Telnyx (Telephony) — Sprint 2+
    telnyx_api_key: str = ""
    telnyx_sip_trunk_id: str = ""
    telnyx_phone_number: str = ""

    # Cal.com (Scheduling) — Sprint 3+
    calcom_api_key: str = ""
    calcom_base_url: str = "https://api.cal.com/v1"

    # Twilio (SMS) — Sprint 4+
    twilio_account_sid: str = ""
    twilio_auth_token: str = ""
    twilio_phone_number: str = ""

    # App
    log_level: str = "INFO"
    environment: str = "development"


settings = Settings()
