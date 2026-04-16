"""
WebSocket voice transport — connects a browser WebSocket to Deepgram
streaming STT and ElevenLabs TTS, with Claude as the conversation engine.

Architecture:
  - Task A (main_loop): reads WebSocket messages, forwards audio to Deepgram
  - Task B (deepgram_listener): processes transcripts from async Queue,
    accumulates utterances with a timer, triggers Claude + TTS
  - Task C (_run_tts): cancellable background task for ElevenLabs TTS
  - Barge-in: if a final transcript arrives during TTS, task is cancelled
"""

from __future__ import annotations

import asyncio
import json
import re
import time
import uuid

from deepgram import DeepgramClient
from elevenlabs import ElevenLabs
from fastapi import WebSocket, WebSocketDisconnect

from src.config import settings
from src.telemetry.logging import get_logger
from src.voice.claude_responder import ClaudeResponder

logger = get_logger("voice.ws_transport")

INPUT_SAMPLE_RATE = 16000
OUTPUT_SAMPLE_RATE = 24000

# ElevenLabs config
ELEVENLABS_VOICE_ID = "cgSgspJ2msm6clMCkdW9"  # Jessica — Playful, Bright, Warm
ELEVENLABS_MODEL_TTS = "eleven_turbo_v2_5"

# Utterance accumulation: wait this long after the last final transcript
# before sending to Claude. Allows multi-part utterances to be combined.
UTTERANCE_TIMEOUT_S = 1.8
# Extended timeout when the utterance looks incomplete (ends mid-sentence)
UTTERANCE_TIMEOUT_INCOMPLETE_S = 3.0

# Words that signal the speaker hasn't finished their thought.
# If the accumulated text ends with one of these, use the longer timeout.
_INCOMPLETE_ENDINGS = frozenset({
    "a", "an", "the", "my", "your", "our", "their", "his", "her", "its",
    "and", "or", "but", "so", "because", "if", "when", "while", "that",
    "which", "who", "whom", "where", "how", "what",
    "have", "has", "had", "do", "does", "did", "will", "would", "can",
    "could", "should", "shall", "may", "might", "must",
    "is", "are", "was", "were", "am", "be", "been", "being",
    "to", "of", "in", "on", "at", "for", "with", "about", "from", "by",
    "not", "any", "some", "also", "just", "like", "than",
    "i", "you", "we", "they", "he", "she", "it",
})


def _split_sentences(text: str) -> list[str]:
    """Split text into sentences for incremental TTS."""
    parts = re.split(r'(?<=[.!?])\s+', text)
    return [p.strip() for p in parts if p.strip()]


async def run_ws_pipeline(ws: WebSocket) -> None:
    await ws.accept()
    logger.info("ws_pipeline_starting")

    # ── Knowledge base context (best-effort — falls back to hardcoded prompt) ──
    kb_context = ""
    try:
        from src.services.knowledge_service import KnowledgeService
        kb_context = KnowledgeService().build_prompt_context()
        if kb_context:
            logger.info("kb_context_loaded", entries_chars=len(kb_context))
    except Exception as e:
        logger.warning("kb_context_unavailable", error=str(e))

    # ── Clinic settings context (best-effort — falls back to hardcoded info) ──
    clinic_context = ""
    try:
        from src.services.clinic_settings_service import ClinicSettingsService
        clinic_context = ClinicSettingsService().build_prompt_context()
        if clinic_context:
            logger.info("clinic_context_loaded", chars=len(clinic_context))
    except Exception as e:
        logger.warning("clinic_context_unavailable", error=str(e))

    responder = ClaudeResponder(
        knowledge_context=kb_context,
        clinic_context=clinic_context,
    )
    tts_client = ElevenLabs(api_key=settings.elevenlabs_api_key)
    dg_client = DeepgramClient(api_key=settings.deepgram_api_key)

    # ── Call persistence (best-effort — never crashes the pipeline) ──
    call_service = None
    call_id = None
    correlation_id = str(uuid.uuid4())
    try:
        from src.services.call_service import CallService
        call_service = CallService()
    except Exception as e:
        logger.warning("call_service_unavailable", error=str(e))

    # ── Emergency detection state ──
    emergency_detected = False
    emergency_severity: str | None = None

    # Shared state
    tts_task: asyncio.Task | None = None
    transcript_queue: asyncio.Queue = asyncio.Queue()
    pending_text_parts: list[str] = []
    utterance_timer: asyncio.TimerHandle | None = None
    respond_event = asyncio.Event()
    pipeline_running = True
    loop = asyncio.get_event_loop()

    # ── Deepgram connection ──
    dg_socket = None

    def _on_dg_message(result):
        """Deepgram SDK callback — runs in SDK's thread. Bridge to async."""
        try:
            loop.call_soon_threadsafe(transcript_queue.put_nowait, result)
        except Exception:
            pass

    def _on_dg_error(error):
        logger.error("deepgram_error", error=str(error), error_type=type(error).__name__)

    def _dg_listen_wrapper():
        """Wrapper to log any exceptions from start_listening."""
        try:
            logger.info("deepgram_listen_started")
            dg_socket.start_listening()
            logger.info("deepgram_listen_ended_normally")
        except Exception as e:
            logger.error("deepgram_listen_crashed", error=str(e), error_type=type(e).__name__)

    async def _cancel_tts():
        nonlocal tts_task
        if tts_task and not tts_task.done():
            tts_task.cancel()
            try:
                await tts_task
            except asyncio.CancelledError:
                pass
            tts_task = None
            logger.info("tts_cancelled")
            try:
                await ws.send_text(json.dumps({"type": "interrupted"}))
            except Exception:
                pass

    async def _run_tts(text: str):
        """Generate and send TTS audio as a cancellable background task."""
        try:
            sentences = _split_sentences(text)
            if not sentences:
                sentences = [text]

            chunk_size = OUTPUT_SAMPLE_RATE * 2 // 10  # ~100ms chunks

            for sentence in sentences:
                def _gen(t=sentence) -> bytes:
                    audio_iter = tts_client.text_to_speech.convert(
                        text=t,
                        voice_id=ELEVENLABS_VOICE_ID,
                        model_id=ELEVENLABS_MODEL_TTS,
                        output_format="pcm_24000",
                    )
                    return b"".join(audio_iter)

                audio_data = await loop.run_in_executor(None, _gen)

                for i in range(0, len(audio_data), chunk_size):
                    await ws.send_bytes(audio_data[i : i + chunk_size])
                    await asyncio.sleep(0)

            logger.info("tts_sent", text_len=len(text))
            await ws.send_text(json.dumps({"type": "tts_done"}))
        except asyncio.CancelledError:
            raise
        except Exception as e:
            logger.error("tts_error", error=str(e))

    async def _respond_to_utterance():
        """Called when utterance timer expires — send accumulated text to Claude + TTS."""
        nonlocal tts_task, emergency_detected, emergency_severity
        combined = " ".join(pending_text_parts).strip()
        pending_text_parts.clear()

        if not combined:
            return

        logger.info("patient_said", text=combined)
        t0 = time.monotonic()

        await ws.send_text(json.dumps({
            "type": "transcript",
            "text": combined,
            "is_final": True,
        }))

        # Persist user turn
        if call_service and call_id:
            try:
                await loop.run_in_executor(
                    None, call_service.add_turn, call_id, "user", combined, None
                )
            except Exception as e:
                logger.warning("turn_save_failed", error=str(e))

        # ── Emergency check (deterministic, before LLM) ──
        from src.voice.emergency_detector import check_emergency

        em = check_emergency(combined, emergency_detected, emergency_severity)
        if em.detected:
            emergency_detected = True
            emergency_severity = em.severity
            response = em.response
            latency = round((time.monotonic() - t0) * 1000)
            logger.warning(
                "emergency_response",
                severity=em.severity,
                matched=em.matched_pattern,
                latency_ms=latency,
            )

            # Flag the call in the database (best-effort)
            if call_service and call_id and em.severity:
                try:
                    await loop.run_in_executor(
                        None, call_service.flag_emergency, call_id, em.severity
                    )
                except Exception as e:
                    logger.warning("emergency_flag_failed", error=str(e))

            # Send emergency indicator to frontend
            await ws.send_text(json.dumps({
                "type": "emergency",
                "severity": em.severity,
            }))
        else:
            # Get Claude response (normal flow)
            response = await loop.run_in_executor(None, responder.respond, combined)
            latency = round((time.monotonic() - t0) * 1000)
            logger.info("claude_responded", text=response[:80], latency_ms=latency)

        # Persist assistant turn
        if call_service and call_id:
            try:
                await loop.run_in_executor(
                    None, call_service.add_turn, call_id, "assistant", response, latency
                )
            except Exception as e:
                logger.warning("turn_save_failed", error=str(e))

        await ws.send_text(json.dumps({
            "type": "response",
            "text": response,
        }))

        # Launch TTS as background task
        tts_task = asyncio.create_task(_run_tts(response))
        await ws.send_text(json.dumps({"type": "listening"}))

    async def deepgram_listener():
        """Process transcripts from the Deepgram async queue."""
        nonlocal utterance_timer

        while pipeline_running:
            try:
                result = await asyncio.wait_for(transcript_queue.get(), timeout=1.0)
            except asyncio.TimeoutError:
                continue
            except asyncio.CancelledError:
                break

            # Extract transcript from the result
            try:
                channel = result.channel
                alt = channel.alternatives[0]
                transcript = alt.transcript.strip()
                is_final = result.is_final
            except (AttributeError, IndexError):
                continue

            if not transcript:
                continue

            if not is_final:
                # Send interim transcript for real-time display
                try:
                    await ws.send_text(json.dumps({
                        "type": "transcript",
                        "text": transcript,
                        "is_final": False,
                    }))
                except Exception:
                    break
                continue

            # ── Final transcript ──
            logger.info("final_transcript", text=transcript)

            # Barge-in: if TTS is playing, cancel it
            if tts_task and not tts_task.done():
                logger.info("barge_in", text=transcript)
                await _cancel_tts()
                # Clear any pending text — user is starting fresh
                pending_text_parts.clear()
                if utterance_timer:
                    utterance_timer.cancel()
                    utterance_timer = None

            # Send user_speaking indicator
            try:
                await ws.send_text(json.dumps({"type": "user_speaking"}))
            except Exception:
                break

            # Accumulate this final transcript
            pending_text_parts.append(transcript)

            # Choose timeout: longer if the utterance looks incomplete
            combined_so_far = " ".join(pending_text_parts).strip()
            last_word = combined_so_far.split()[-1].lower().rstrip(".,!?") if combined_so_far else ""
            timeout = (
                UTTERANCE_TIMEOUT_INCOMPLETE_S
                if last_word in _INCOMPLETE_ENDINGS
                else UTTERANCE_TIMEOUT_S
            )

            # Reset the utterance timer
            if utterance_timer:
                utterance_timer.cancel()

            utterance_timer = loop.call_later(
                timeout,
                lambda: asyncio.ensure_future(_respond_to_utterance()),
            )

    async def main_loop():
        """Read WebSocket messages and forward audio to Deepgram."""
        nonlocal pipeline_running

        while pipeline_running:
            try:
                message = await asyncio.wait_for(ws.receive(), timeout=30.0)
            except asyncio.TimeoutError:
                # Send keep-alive to Deepgram
                if dg_socket:
                    try:
                        await loop.run_in_executor(None, dg_socket.send_keep_alive)
                    except Exception:
                        pass
                continue
            except (WebSocketDisconnect, asyncio.CancelledError):
                break

            if "bytes" in message:
                chunk = message["bytes"]
                if dg_socket:
                    try:
                        await loop.run_in_executor(None, dg_socket.send_media, chunk)
                    except Exception as e:
                        logger.error("dg_send_error", error=str(e))

            elif "text" in message:
                data = json.loads(message["text"])
                if data.get("type") == "stop":
                    logger.info("client_requested_stop")
                    await _cancel_tts()
                    break

        pipeline_running = False

    try:
        await ws.send_text(json.dumps({"type": "started"}))

        # ── Create call record ──
        if call_service:
            try:
                record = await loop.run_in_executor(
                    None, call_service.start_call, correlation_id
                )
                call_id = record.id
            except Exception as e:
                logger.warning("call_create_failed", error=str(e))

        # ── Greeting ──
        greeting = responder.respond("")
        await ws.send_text(json.dumps({"type": "response", "text": greeting}))

        # Persist greeting
        if call_service and call_id:
            try:
                await loop.run_in_executor(
                    None, call_service.add_turn, call_id, "assistant", greeting, None
                )
            except Exception as e:
                logger.warning("turn_save_failed", error=str(e))

        # Send greeting TTS (blocking — no barge-in needed for greeting)
        def _gen_greeting() -> bytes:
            audio_iter = tts_client.text_to_speech.convert(
                text=greeting,
                voice_id=ELEVENLABS_VOICE_ID,
                model_id=ELEVENLABS_MODEL_TTS,
                output_format="pcm_24000",
            )
            return b"".join(audio_iter)

        greeting_audio = await loop.run_in_executor(None, _gen_greeting)
        chunk_size = OUTPUT_SAMPLE_RATE * 2 // 10
        for i in range(0, len(greeting_audio), chunk_size):
            await ws.send_bytes(greeting_audio[i : i + chunk_size])
        await ws.send_text(json.dumps({"type": "tts_done"}))

        # ── Start Deepgram streaming connection ──
        from deepgram.core.events import EventType

        # NOTE: boolean params must be passed as raw strings via request_options
        # because the SDK encodes Python True as "True" (not "true"), which
        # Deepgram rejects with HTTP 400.
        # Must keep a reference to the context manager so it doesn't get
        # garbage-collected (which would close the websocket immediately).
        dg_cm = dg_client.listen.v1.connect(
            model="nova-3",
            encoding="linear16",
            sample_rate=INPUT_SAMPLE_RATE,
            channels=1,
            endpointing=300,
            language="en",
            request_options={
                "additional_query_parameters": {
                    "interim_results": "true",
                    "punctuate": "true",
                    "smart_format": "true",
                },
            },
        )
        dg_socket = dg_cm.__enter__()

        dg_socket.on(EventType.MESSAGE, _on_dg_message)
        dg_socket.on(EventType.ERROR, _on_dg_error)

        # Start Deepgram listening in a background thread (it blocks)
        dg_listen_future = loop.run_in_executor(None, _dg_listen_wrapper)
        # Give the listener thread time to start before sending audio
        await asyncio.sleep(0.3)
        logger.info("deepgram_ready")

        await ws.send_text(json.dumps({"type": "listening"}))

        # ── Run main loop + deepgram listener concurrently ──
        listener_task = asyncio.create_task(deepgram_listener())

        try:
            await main_loop()
        finally:
            pipeline_running = False
            listener_task.cancel()
            try:
                await listener_task
            except asyncio.CancelledError:
                pass

    except WebSocketDisconnect:
        logger.info("ws_disconnected")
    except Exception as e:
        logger.error("ws_pipeline_error", error=str(e), exc_info=True)
        try:
            await ws.send_text(json.dumps({"type": "error", "message": str(e)}))
        except Exception:
            pass
    finally:
        pipeline_running = False
        if utterance_timer:
            utterance_timer.cancel()
        if tts_task and not tts_task.done():
            tts_task.cancel()
        # Persist call end
        if call_service and call_id:
            try:
                await loop.run_in_executor(
                    None, call_service.end_call, call_id, responder.messages
                )
            except Exception as e:
                logger.warning("call_end_failed", error=str(e))
        if dg_socket:
            try:
                await loop.run_in_executor(None, dg_socket.send_close_stream)
            except Exception:
                pass
            try:
                dg_cm.__exit__(None, None, None)
            except Exception:
                pass
        logger.info("ws_pipeline_ended")
        try:
            await ws.close()
        except Exception:
            pass
