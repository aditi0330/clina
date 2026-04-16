"""
Voice pipeline — Pipecat-based pipeline wiring Deepgram STT, Cartesia TTS,
and the Clina rule-based responder.

For the test-call demo this runs over a WebSocket transport.
Production will use LiveKit WebRTC transport.
"""

from __future__ import annotations

import asyncio
from typing import AsyncGenerator

from pipecat.frames.frames import (
    EndFrame,
    Frame,
    TextFrame,
    TranscriptionFrame,
)
from pipecat.pipeline.pipeline import Pipeline
from pipecat.pipeline.runner import PipelineRunner
from pipecat.pipeline.task import PipelineParams, PipelineTask
from pipecat.processors.frame_processor import FrameDirection, FrameProcessor
from pipecat.services.cartesia import CartesiaTTSService
from pipecat.services.deepgram import DeepgramSTTService
from pipecat.transports.services.helpers.daily_rest import DailyRESTHelper

from src.config import settings
from src.voice.responder import ClinaResponder
from src.telemetry.logging import get_logger

logger = get_logger("voice.pipeline")


class ClinaLLMProcessor(FrameProcessor):
    """
    Processor that sits between STT and TTS in the pipeline.
    Receives TranscriptionFrames from Deepgram and emits TextFrames
    for Cartesia to synthesize.
    """

    def __init__(self) -> None:
        super().__init__()
        self.responder = ClinaResponder()

    async def process_frame(self, frame: Frame, direction: FrameDirection) -> AsyncGenerator[Frame, None]:
        await super().process_frame(frame, direction)

        if isinstance(frame, TranscriptionFrame):
            text = frame.text.strip()
            if text:
                logger.info("patient_said", text=text, turn=self.responder.ctx.turn_count)
                response = self.responder.respond(text)
                logger.info("clina_responds", text=response[:80] + "...")
                yield TextFrame(text=response)
        else:
            yield frame


def create_deepgram_stt() -> DeepgramSTTService:
    """Create Deepgram STT service configured for streaming medical speech."""
    return DeepgramSTTService(
        api_key=settings.deepgram_api_key,
        params=DeepgramSTTService.InputParams(
            model="nova-3",
            language="en-US",
            encoding="linear16",
            sample_rate=16000,
            channels=1,
            interim_results=True,
            smart_format=True,
            punctuate=True,
            endpointing=300,  # ms of silence before finalizing
        ),
    )


def create_cartesia_tts() -> CartesiaTTSService:
    """Create Cartesia TTS service configured for warm conversational voice."""
    return CartesiaTTSService(
        api_key=settings.cartesia_api_key,
        voice_id="a0e99841-438c-4a64-b679-ae501e7d6091",  # Cartesia "Sophia" voice
        params=CartesiaTTSService.InputParams(
            encoding="pcm_s16le",
            sample_rate=16000,
            language="en",
        ),
    )


async def create_pipeline(
    transport_input: FrameProcessor,
    transport_output: FrameProcessor,
) -> tuple[PipelineTask, PipelineRunner]:
    """
    Build and return the full Pipecat pipeline + runner.

    Args:
        transport_input: Frame processor that provides audio input frames
        transport_output: Frame processor that consumes audio output frames

    Returns:
        Tuple of (PipelineTask, PipelineRunner) — caller should await runner.run(task).
    """
    stt = create_deepgram_stt()
    tts = create_cartesia_tts()
    llm = ClinaLLMProcessor()

    pipeline = Pipeline(
        [
            transport_input,   # Audio in (WebSocket or WebRTC)
            stt,               # Deepgram Nova-3 streaming STT
            llm,               # Clina response engine
            tts,               # Cartesia Sonic streaming TTS
            transport_output,  # Audio out
        ]
    )

    task = PipelineTask(
        pipeline,
        params=PipelineParams(
            allow_interruptions=True,
            enable_metrics=True,
        ),
    )

    runner = PipelineRunner()
    return task, runner
