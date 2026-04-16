"""FastAPI application entry point for the AI Receptionist backend."""

from contextlib import asynccontextmanager
from typing import AsyncGenerator

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from src.api.routes.calls import router as calls_router
from src.api.routes.knowledge import router as knowledge_router
from src.api.routes.settings import router as settings_router
from src.api.routes.voice import router as voice_router
from src.config import settings
from src.telemetry.logging import setup_logging, get_logger


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncGenerator[None, None]:
    setup_logging()
    logger = get_logger("main")
    logger.info("starting", environment=settings.environment)
    yield
    logger.info("shutting_down")


app = FastAPI(
    title="Clina AI Receptionist",
    version="0.1.0",
    lifespan=lifespan,
)

# CORS — allow the Next.js dashboard in development
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Routes
app.include_router(voice_router, prefix="/api")
app.include_router(calls_router, prefix="/api/v1")
app.include_router(knowledge_router, prefix="/api/v1")
app.include_router(settings_router, prefix="/api/v1")


@app.get("/health")
async def health() -> dict[str, str]:
    return {"status": "ok"}
