"""Voice WebSocket route for the test-call feature."""

from fastapi import APIRouter, WebSocket

from src.voice.ws_transport import run_ws_pipeline

router = APIRouter(prefix="/voice", tags=["voice"])


@router.websocket("/ws")
async def voice_ws(ws: WebSocket) -> None:
    """
    WebSocket endpoint for real-time voice calls.

    The client streams raw PCM audio (s16le, 16kHz, mono) as binary messages.
    The server responds with:
      - Transcript events (JSON text messages)
      - AI response events (JSON text messages)
      - TTS audio (binary messages, PCM s16le, 24kHz, mono)
      - TTS done events (JSON text messages)
    """
    await run_ws_pipeline(ws)
