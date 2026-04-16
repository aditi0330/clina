"""
Clina AI Responder — rule-based conversation engine for the dental receptionist.

This module processes transcribed patient speech and produces contextual responses.
In production this will be replaced by an LLM with function calling, but the
rule-based engine provides instant responses with zero LLM latency for the demo
and serves as the fallback layer.
"""

from __future__ import annotations

from dataclasses import dataclass, field


@dataclass
class ConversationContext:
    greeted: bool = False
    last_intent: str = ""
    patient_type: str = ""  # "new" | "returning" | ""
    patient_name: str = ""
    offered_times: bool = False
    confirmed_appointment: bool = False
    turn_count: int = 0


def _matches(text: str, *patterns: str) -> bool:
    lower = text.lower()
    return any(p in lower for p in patterns)


class ClinaResponder:
    """Stateful conversation engine that tracks context across turns."""

    def __init__(self) -> None:
        self.ctx = ConversationContext()

    def reset(self) -> None:
        self.ctx = ConversationContext()

    def respond(self, user_text: str) -> str:
        """Return a response string given the user's transcribed speech."""
        self.ctx.turn_count += 1
        lower = user_text.lower().strip()
        ctx = self.ctx

        # ── Opening greeting (keep it short — long greetings feel robotic) ──
        if not ctx.greeted:
            ctx.greeted = True
            return (
                "Hi there! Thanks for calling Bright Smile Dental. "
                "This is Clina. How can I help you today?"
            )

        # ── Emergency ──
        if _matches(lower, "emergency", "chest pain", "can't breathe", "cant breathe",
                     "bleeding", "severe pain", "hurt bad", "911", "dying"):
            return (
                "Oh gosh, that sounds serious. If this is a medical emergency, "
                "please call 911 right away. Otherwise, let me transfer you to our "
                "clinical team immediately."
            )

        # ── Transfer to human ──
        if _matches(lower, "speak to a person", "talk to someone", "transfer me",
                     "real person", "human", "talk to a human", "speak to someone",
                     "receptionist", "front desk", "operator", "representative"):
            return (
                "Of course! Let me get you connected with our front desk. "
                "One moment please."
            )

        # ── Greetings ──
        if _matches(lower, "hello", "hi", "hey", "good morning", "good afternoon",
                     "good evening", "how are you", "what's up", "howdy") and ctx.turn_count <= 2:
            return (
                "Hey! I'm doing great, thanks. What can I help you with?"
            )

        # ── Yes / affirmative ──
        if _is_affirmative(lower):
            return self._handle_yes()

        # ── No / negative ──
        if _is_negative(lower):
            return "No worries at all! Have a great rest of your day."

        # ── Scheduling ──
        if _matches(lower, "appointment", "schedule", "book", "come in", "see the doctor",
                     "see a doctor", "see the dentist", "visit", "check up", "checkup",
                     "cleaning", "check-up", "available", "opening", "slot", "free time"):
            return self._handle_scheduling(lower)

        # ── Day selection within scheduling flow ──
        if (_matches(lower, "tuesday", "wednesday", "friday", "thursday", "monday")
                and ctx.last_intent == "scheduling"):
            return self._handle_day_selection(lower)

        # ── Cancel / reschedule ──
        if _matches(lower, "cancel", "reschedule", "change my appointment", "move my appointment"):
            ctx.last_intent = "cancel_reschedule"
            action = "cancel" if _matches(lower, "cancel") else "reschedule"
            return f"Sure, I can help you {action}. What name is the appointment under?"

        # ── Insurance ──
        if _matches(lower, "insurance", "accept", "coverage", "copay", "in network",
                     "in-network", "dental plan", "blue cross", "aetna", "cigna",
                     "delta dental", "metlife", "united healthcare", "guardian", "humana"):
            return self._handle_insurance(lower)

        # ── Hours ──
        if _matches(lower, "hours", "open", "close", "when do you", "what time",
                     "are you open", "business hours", "weekend", "saturday", "sunday"):
            return self._handle_hours(lower)

        # ── Location ──
        if _matches(lower, "where", "address", "location", "directions", "find you",
                     "how to get", "parking", "which street"):
            ctx.last_intent = "location"
            if _matches(lower, "parking"):
                return "Free parking in the building garage! We're at 456 Health Center Drive, Suite 200, Austin. Anything else?"
            return "We're at 456 Health Center Drive, Suite 200 in Austin, Texas 78701. Free parking in the garage. Can I help with anything else?"

        # ── Services ──
        if _matches(lower, "services", "offer", "do you do", "treatments", "procedures",
                     "what kind", "whitening", "invisalign", "braces", "crown", "root canal",
                     "filling", "extraction", "implant", "veneers", "x-ray", "xray"):
            return self._handle_services(lower)

        # ── Providers ──
        if _matches(lower, "doctor", "dentist", "provider", "who works", "dr.",
                     "specialist", "orthodont", "pediatric"):
            return self._handle_providers(lower)

        # ── Cost / pricing ──
        if _matches(lower, "cost", "price", "how much", "fee", "charge", "expensive",
                     "afford", "pay", "payment plan", "financing"):
            ctx.last_intent = "pricing"
            return (
                "It depends on the treatment, but we always go over pricing upfront. "
                "We take most insurance and offer payment plans too. "
                "Want to come in for a consultation?"
            )

        # ── Pain / toothache ──
        if _matches(lower, "pain", "toothache", "tooth ache", "hurts", "swollen",
                     "broken tooth", "chipped", "sensitive", "cavity", "tooth broke",
                     "gum", "sore"):
            ctx.last_intent = "scheduling"
            return (
                "Oh no, I'm sorry to hear that! Let's get you in as soon as possible. "
                "Do you prefer morning or afternoon?"
            )

        # ── Appointment lookup ──
        if _matches(lower, "confirm", "what time is my", "when is my", "do i have",
                     "my appointment", "check my", "look up"):
            return "Sure! Can you give me the name or phone number on the appointment?"

        # ── Wait time ──
        if _matches(lower, "how long", "wait time", "how quick", "same day"):
            ctx.last_intent = "scheduling"
            return (
                "For routine visits, usually a few days. For urgent issues, "
                "we try for same-day or next-day. Want me to check the earliest opening?"
            )

        # ── Prescription ──
        if _matches(lower, "prescription", "refill", "medication", "medicine",
                     "antibiotic", "pain killer"):
            return "Prescriptions go through our clinical team. Let me transfer you now, one moment!"

        # ── New patient info ──
        if _matches(lower, "new patient", "first time", "never been", "what do i need",
                     "what to bring", "first visit"):
            ctx.patient_type = "new"
            return (
                "Welcome! Just bring your photo ID, insurance card, and any recent dental records. "
                "First visits are about an hour. Want to go ahead and schedule?"
            )

        # ── Thank you / goodbye ──
        if _matches(lower, "thank", "thanks", "bye", "goodbye", "that's all", "that is all",
                     "have a good", "have a great", "take care", "appreciate"):
            return "You're welcome! Thanks for calling. Have a wonderful day!"

        # ── Morning / afternoon preference in scheduling ──
        if _matches(lower, "morning", "afternoon", "evening") and ctx.last_intent == "scheduling":
            ctx.offered_times = True
            if _matches(lower, "morning"):
                return "For mornings, I have Wednesday at 10 AM or Thursday at 9 AM. Which one?"
            return "For afternoons, Tuesday at 2 PM or Friday at 3 PM. Which works?"

        # ── Name capture in scheduling flow ──
        if (ctx.last_intent == "scheduling" and ctx.turn_count > 1
                and len(user_text.split()) <= 5 and "?" not in lower):
            if not ctx.patient_name:
                ctx.patient_name = user_text.strip()
                ctx.offered_times = True
                return (
                    f"Thanks, {ctx.patient_name}! I have Tuesday at 2 PM, Wednesday at 10 AM, "
                    "or Friday at 3 PM. Which works best?"
                )

        # ── General questions ──
        if "?" in lower or _matches(lower, "can you", "do you", "is there", "are there",
                                     "could you", "would you", "tell me",
                                     "i want to know", "i was wondering"):
            return (
                "Great question! I can help with appointments, hours, insurance, "
                "services, or directions. What would you like to know?"
            )

        # ── Short acknowledgments ──
        if _is_acknowledgment(lower):
            return "Is there anything else I can help you with?"

        # ── Fallback ──
        return (
            "I'd love to help! I can assist with appointments, office hours, insurance, "
            "services, or directions. What are you looking for?"
        )

    # ── Private intent handlers ──

    def _handle_yes(self) -> str:
        ctx = self.ctx
        if ctx.last_intent == "scheduling" and not ctx.patient_type:
            return "Great! Are you a new patient or have you been here before?"
        if ctx.last_intent == "scheduling" and ctx.offered_times:
            ctx.confirmed_appointment = True
            return (
                "Perfect, you're all set! You'll get a confirmation text shortly. "
                "Just arrive about 10 minutes early with your insurance card and ID. "
                "Anything else I can help with?"
            )
        if ctx.last_intent in ("hours", "location", "services", "insurance"):
            ctx.last_intent = "scheduling"
            return "Sure! Would you like to schedule an appointment? Are you a new or returning patient?"
        return "Of course! What can I help you with?"

    def _handle_scheduling(self, lower: str) -> str:
        ctx = self.ctx
        ctx.last_intent = "scheduling"

        if _matches(lower, "new patient", "first time", "never been", "first visit"):
            ctx.patient_type = "new"
            ctx.offered_times = True
            return (
                "Welcome! We'd love to see you. Dr. Smith has Tuesday at 2 PM, "
                "and Dr. Patel has Thursday at 10 AM. Which works better?"
            )
        if _matches(lower, "returning", "existing", "been there", "been before",
                     "come before", "regular", "patient there"):
            ctx.patient_type = "returning"
            ctx.offered_times = True
            return (
                "Welcome back! I have Tuesday at 2 PM, Wednesday at 10 AM, "
                "or Friday at 3 PM. What works for you?"
            )

        if ctx.offered_times:
            return self._handle_time_selection(lower)

        if not ctx.patient_type:
            return "I'd love to get you booked! Are you a new patient or have you been here before?"

        ctx.offered_times = True
        return (
            "Let me check. I have Tuesday at 2 PM, Wednesday at 10 AM, "
            "or Friday at 3 PM. Do any of those work?"
        )

    def _handle_time_selection(self, lower: str) -> str:
        ctx = self.ctx
        if _matches(lower, "tuesday", "2:00", "2 pm", "first one"):
            ctx.confirmed_appointment = True
            return "Tuesday at 2 PM with Dr. Smith, you're booked! I'll text you a confirmation. Anything else?"
        if _matches(lower, "wednesday", "10:00", "10 am", "second"):
            ctx.confirmed_appointment = True
            return "Wednesday at 10 AM, you're all set! Confirmation text is on its way. Anything else?"
        if _matches(lower, "friday", "3:00", "3 pm", "third", "last one"):
            ctx.confirmed_appointment = True
            return "Friday at 3 PM, perfect! You're booked. I'll send a confirmation. Need anything else?"
        if _matches(lower, "thursday", "10", "patel"):
            ctx.confirmed_appointment = True
            return "Thursday at 10 AM with Dr. Patel, done! Confirmation coming your way. Anything else?"
        return "I have 9 AM, 11:30 AM, and 2 PM available. Which time works best?"

    def _handle_day_selection(self, lower: str) -> str:
        ctx = self.ctx
        ctx.offered_times = True
        if _matches(lower, "tuesday"):
            ctx.confirmed_appointment = True
            return "Tuesday at 2 PM, booked! I'll text you a confirmation. Anything else?"
        if _matches(lower, "wednesday"):
            ctx.confirmed_appointment = True
            return "Wednesday at 10 AM, you're all set! Confirmation on its way. Anything else?"
        if _matches(lower, "friday"):
            ctx.confirmed_appointment = True
            return "Friday at 3 PM, done! I'll send a confirmation. Anything else?"
        return "I have 9 AM, 11:30 AM, and 2 PM available. Which works best?"

    def _handle_insurance(self, lower: str) -> str:
        self.ctx.last_intent = "insurance"
        plans = {
            "blue cross": "Blue Cross Blue Shield",
            "bcbs": "Blue Cross Blue Shield",
            "aetna": "Aetna",
            "cigna": "Cigna",
            "delta dental": "Delta Dental",
            "metlife": "MetLife",
            "united healthcare": "United Healthcare",
            "united health": "United Healthcare",
        }
        for key, name in plans.items():
            if key in lower:
                return f"Yes, we accept {name}! Would you like to schedule an appointment?"
        return (
            "We accept most major plans — Aetna, Blue Cross, Cigna, Delta Dental, MetLife, "
            "United Healthcare, and more. Which plan do you have?"
        )

    def _handle_hours(self, lower: str) -> str:
        self.ctx.last_intent = "hours"
        if _matches(lower, "saturday", "weekend"):
            return "Saturdays we're open 9 AM to 1 PM. Closed Sundays. Want to book a Saturday?"
        if _matches(lower, "sunday"):
            return "We're closed Sundays, but open Saturdays 9 to 1. Want to schedule then?"
        return (
            "We're open Monday through Friday, 8 AM to 5 PM, and Saturdays 9 AM to 1 PM. "
            "Would you like to schedule a visit?"
        )

    def _handle_services(self, lower: str) -> str:
        self.ctx.last_intent = "services"
        if _matches(lower, "whitening"):
            return "Yes! We do in-office whitening and take-home kits. Want to schedule a consultation?"
        if _matches(lower, "invisalign", "braces"):
            return "We do Invisalign! Dr. Chen is our orthodontist. Want me to book a consultation?"
        if _matches(lower, "crown", "root canal", "filling"):
            return "Yep, Dr. Smith handles fillings, crowns, and root canals. Want to get scheduled?"
        if _matches(lower, "implant"):
            return "We do implants! Want to set up a consultation to discuss your options?"
        return (
            "We offer cleanings, exams, fillings, crowns, whitening, Invisalign, and more. "
            "Anything specific you're interested in?"
        )

    def _handle_providers(self, lower: str) -> str:
        self.ctx.last_intent = "providers"
        if _matches(lower, "orthodont", "braces", "invisalign"):
            return "Dr. Chen does orthodontics, Monday, Wednesday, and Friday. Want to book with him?"
        if _matches(lower, "pediatric", "kids", "child", "children"):
            return "Dr. Patel is our pediatric dentist, Tuesdays and Thursdays. She's great with kids! Want to book?"
        return (
            "We have Dr. Smith for general dentistry, Dr. Chen for orthodontics, "
            "and Dr. Patel for pediatric. Who would you like to see?"
        )


# ── Helper predicates ──

def _is_affirmative(lower: str) -> bool:
    import re
    return bool(re.match(
        r"^(yes|yeah|yep|sure|ok|okay|please|yea|absolutely|definitely|"
        r"that works|sounds good|perfect|great)\b", lower
    ))


def _is_negative(lower: str) -> bool:
    import re
    return bool(re.match(
        r"^(no|nope|nah|not really|i'm good|that's it|that's all|"
        r"nothing else|no thanks|no thank you)\b", lower
    ))


def _is_acknowledgment(lower: str) -> bool:
    import re
    return bool(re.match(
        r"^(i see|got it|alright|right|uh huh|hmm|oh|ah|interesting|cool|nice)\b", lower
    ))
