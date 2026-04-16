"""Deterministic emergency detection for the voice pipeline.

Safety-critical: this module uses keyword matching — NOT an LLM —
to guarantee reliable detection and a scripted response every time.
The scripted response is spoken aloud via TTS.

Design decisions:
  - Keywords are checked against the full accumulated utterance (lowercased).
  - Two severity tiers: CRITICAL (call 911) and URGENT (come in / call back).
  - Once an emergency is detected for a call, every subsequent utterance
    continues to get the emergency response (no "un-detecting").
  - The module is stateless per utterance — the caller tracks the flag.
"""

from __future__ import annotations

import re

from src.telemetry.logging import get_logger

logger = get_logger("voice.emergency_detector")


# ── Critical emergencies: instruct caller to call 911 ──
# These suggest a life-threatening or severe medical situation.
_CRITICAL_PATTERNS: list[re.Pattern] = [
    re.compile(p, re.IGNORECASE)
    for p in [
        r"\bcall\s*911\b",
        r"\b911\b",
        r"\bcan'?t\s+breathe?\b",
        r"\bnot\s+breathing\b",
        r"\bchest\s+pain\b",
        r"\bheart\s+attack\b",
        r"\bstroke\b",
        r"\bseizure\b",
        r"\bunconscious\b",
        r"\bpassed?\s+out\b",
        r"\bsevere\s+(bleeding|hemorrhag)",
        r"\bchok(e|ing)\b",
        r"\ballergic\s+reaction\b",
        r"\banaphyla",
        r"\bswelling.*(throat|tongue|airway)\b",
        r"\bcan'?t\s+swallow\b",
        r"\bface.*(numb|droop)\b",
        r"\bhead\s+(trauma|injury)\b",
        r"\bjaw.*(broken|fractured)\b",
        r"\bknocked\s+out.*(teeth|tooth)\b",
    ]
]

# ── Urgent situations: dental emergencies, need same-day care ──
# Not 911-worthy but need prompt professional attention.
_URGENT_PATTERNS: list[re.Pattern] = [
    re.compile(p, re.IGNORECASE)
    for p in [
        r"\bsevere\s+pain\b",
        r"\bextreme\s+pain\b",
        r"\bunbearable\s+pain\b",
        r"\bexcruciat",
        r"\babscess\b",
        r"\bswollen\s+(face|jaw|gum|cheek)\b",
        r"\bpus\b",
        r"\binfect(ed|ion)\b.*\b(tooth|teeth|gum|mouth)\b",
        r"\bbroken\s+(tooth|teeth|crown|filling)\b",
        r"\btooth.*(crack|broke|split|shatter)\b",
        r"\bbleeding.*(won'?t|doesn'?t|not)\s+stop\b",
        r"\bbleeding\s+(a\s+lot|heavily|profusely)\b",
        r"\bknocked\s+out\s+(a\s+)?(tooth|teeth)\b",
        r"\btooth.*(fell|come|came)\s+out\b",
        r"\bwire.*(pok|stab|stuck)\b",
        r"\btemporary.*(crown|cap).*(fell|come|came)\s+(off|out)\b",
    ]
]

# ── Scripted responses ──

CRITICAL_RESPONSE = (
    "This sounds like a medical emergency. Please hang up and call 911 "
    "right away. If someone is with you, have them call while you stay on "
    "the line with emergency services. Your safety comes first — we'll be "
    "here whenever you need us after."
)

URGENT_RESPONSE = (
    "I can tell you're in a lot of discomfort, and I'm sorry you're going "
    "through that. This sounds like it needs attention right away. Let me "
    "transfer you to our team so they can get you in as soon as possible today."
)

# Response for subsequent utterances after emergency was already detected
FOLLOWUP_CRITICAL_RESPONSE = (
    "Please call 911 immediately — they can help you right away. "
    "We'll be here for any follow-up you need after."
)

FOLLOWUP_URGENT_RESPONSE = (
    "I'm transferring you to our team right now so they can help. "
    "Please stay on the line."
)


class EmergencyResult:
    """Result of an emergency check."""

    __slots__ = ("detected", "severity", "response", "matched_pattern")

    def __init__(
        self,
        detected: bool = False,
        severity: str | None = None,
        response: str = "",
        matched_pattern: str = "",
    ):
        self.detected = detected
        self.severity = severity      # "critical" | "urgent" | None
        self.response = response
        self.matched_pattern = matched_pattern


def check_emergency(
    text: str,
    already_detected: bool = False,
    previous_severity: str | None = None,
) -> EmergencyResult:
    """Check an utterance for emergency signals.

    Args:
        text: The user's utterance (will be lowercased internally).
        already_detected: Whether an emergency was already flagged this call.
        previous_severity: The severity of the previous detection ("critical"/"urgent").

    Returns:
        EmergencyResult with detection flag, severity, and scripted response.
    """
    if not text or not text.strip():
        return EmergencyResult()

    lowered = text.lower()

    # Check critical patterns first (higher priority)
    for pattern in _CRITICAL_PATTERNS:
        match = pattern.search(lowered)
        if match:
            logger.warning(
                "emergency_detected",
                severity="critical",
                matched=match.group(),
                text=text[:100],
            )
            return EmergencyResult(
                detected=True,
                severity="critical",
                response=CRITICAL_RESPONSE if not already_detected else FOLLOWUP_CRITICAL_RESPONSE,
                matched_pattern=match.group(),
            )

    # Check urgent patterns
    for pattern in _URGENT_PATTERNS:
        match = pattern.search(lowered)
        if match:
            logger.warning(
                "emergency_detected",
                severity="urgent",
                matched=match.group(),
                text=text[:100],
            )
            return EmergencyResult(
                detected=True,
                severity="urgent",
                response=URGENT_RESPONSE if not already_detected else FOLLOWUP_URGENT_RESPONSE,
                matched_pattern=match.group(),
            )

    # If previously detected, continue emergency mode
    if already_detected:
        response = (
            FOLLOWUP_CRITICAL_RESPONSE
            if previous_severity == "critical"
            else FOLLOWUP_URGENT_RESPONSE
        )
        return EmergencyResult(
            detected=True,
            severity=previous_severity,
            response=response,
        )

    return EmergencyResult()
