// Mock data for dashboard development — will be replaced with Supabase queries

export type Call = {
  id: string;
  callerPhone: string;
  callerName: string | null;
  direction: "inbound" | "outbound";
  intent: string;
  outcome: "resolved" | "escalated" | "voicemail" | "abandoned";
  durationSec: number;
  startedAt: string;
  endedAt: string;
};

export type KnowledgeEntry = {
  id: string;
  category: "faq" | "policy" | "service" | "prep_instructions";
  question: string;
  answer: string;
  active: boolean;
  updatedAt: string;
};

export const mockCalls: Call[] = [
  {
    id: "c1",
    callerPhone: "(555) 234-5678",
    callerName: "Sarah Mitchell",
    direction: "inbound",
    intent: "Schedule appointment",
    outcome: "resolved",
    durationSec: 142,
    startedAt: "2026-04-13T09:12:00Z",
    endedAt: "2026-04-13T09:14:22Z",
  },
  {
    id: "c2",
    callerPhone: "(555) 345-6789",
    callerName: "James Rivera",
    direction: "inbound",
    intent: "Insurance question",
    outcome: "resolved",
    durationSec: 98,
    startedAt: "2026-04-13T09:25:00Z",
    endedAt: "2026-04-13T09:26:38Z",
  },
  {
    id: "c3",
    callerPhone: "(555) 456-7890",
    callerName: "Maria Lopez",
    direction: "inbound",
    intent: "Transfer to staff",
    outcome: "escalated",
    durationSec: 67,
    startedAt: "2026-04-13T09:31:00Z",
    endedAt: "2026-04-13T09:32:07Z",
  },
  {
    id: "c4",
    callerPhone: "(555) 567-8901",
    callerName: "David Chen",
    direction: "inbound",
    intent: "Cancel appointment",
    outcome: "resolved",
    durationSec: 115,
    startedAt: "2026-04-13T09:45:00Z",
    endedAt: "2026-04-13T09:46:55Z",
  },
  {
    id: "c5",
    callerPhone: "(555) 678-9012",
    callerName: null,
    direction: "inbound",
    intent: "Office hours",
    outcome: "resolved",
    durationSec: 34,
    startedAt: "2026-04-13T10:02:00Z",
    endedAt: "2026-04-13T10:02:34Z",
  },
  {
    id: "c6",
    callerPhone: "(555) 789-0123",
    callerName: "Emily Watson",
    direction: "inbound",
    intent: "Schedule appointment",
    outcome: "resolved",
    durationSec: 178,
    startedAt: "2026-04-13T10:15:00Z",
    endedAt: "2026-04-13T10:17:58Z",
  },
  {
    id: "c7",
    callerPhone: "(555) 890-1234",
    callerName: "Robert Kim",
    direction: "inbound",
    intent: "Rx refill request",
    outcome: "escalated",
    durationSec: 89,
    startedAt: "2026-04-13T10:30:00Z",
    endedAt: "2026-04-13T10:31:29Z",
  },
  {
    id: "c8",
    callerPhone: "(555) 901-2345",
    callerName: "Lisa Patel",
    direction: "inbound",
    intent: "Reschedule appointment",
    outcome: "resolved",
    durationSec: 156,
    startedAt: "2026-04-13T10:48:00Z",
    endedAt: "2026-04-13T10:50:36Z",
  },
  {
    id: "c9",
    callerPhone: "(555) 012-3456",
    callerName: null,
    direction: "inbound",
    intent: "Insurance question",
    outcome: "voicemail",
    durationSec: 12,
    startedAt: "2026-04-13T11:05:00Z",
    endedAt: "2026-04-13T11:05:12Z",
  },
  {
    id: "c10",
    callerPhone: "(555) 123-4567",
    callerName: "Angela Torres",
    direction: "inbound",
    intent: "Schedule appointment",
    outcome: "resolved",
    durationSec: 201,
    startedAt: "2026-04-13T11:22:00Z",
    endedAt: "2026-04-13T11:25:21Z",
  },
];

export const mockCallVolume = [
  { day: "Mon", answered: 40, escalated: 5 },
  { day: "Tue", answered: 55, escalated: 7 },
  { day: "Wed", answered: 38, escalated: 4 },
  { day: "Thu", answered: 62, escalated: 8 },
  { day: "Fri", answered: 48, escalated: 6 },
  { day: "Sat", answered: 22, escalated: 2 },
  { day: "Sun", answered: 15, escalated: 1 },
];

export const mockIntentBreakdown = [
  { intent: "Schedule appointment", count: 42, pct: 42 },
  { intent: "Insurance question", count: 24, pct: 24 },
  { intent: "Office hours / directions", count: 18, pct: 18 },
  { intent: "Cancel / reschedule", count: 11, pct: 11 },
  { intent: "Other", count: 5, pct: 5 },
];

export const mockKnowledgeBase: KnowledgeEntry[] = [
  {
    id: "kb1",
    category: "faq",
    question: "What are your office hours?",
    answer: "We are open Monday through Friday from 8:00 AM to 5:00 PM, and Saturday from 9:00 AM to 1:00 PM. We are closed on Sundays.",
    active: true,
    updatedAt: "2026-04-10T12:00:00Z",
  },
  {
    id: "kb2",
    category: "faq",
    question: "Where are you located?",
    answer: "We are located at 456 Health Center Drive, Suite 200, Austin, TX 78701. Free parking is available in the building garage.",
    active: true,
    updatedAt: "2026-04-10T12:00:00Z",
  },
  {
    id: "kb3",
    category: "faq",
    question: "Do you accept my insurance?",
    answer: "We accept most major insurance plans including Aetna, Blue Cross Blue Shield, Cigna, Delta Dental, MetLife, and United Healthcare. Please call us to verify your specific plan.",
    active: true,
    updatedAt: "2026-04-10T12:00:00Z",
  },
  {
    id: "kb4",
    category: "policy",
    question: "What is your cancellation policy?",
    answer: "We require 24 hours notice for cancellations. Late cancellations or no-shows may be subject to a $50 fee.",
    active: true,
    updatedAt: "2026-04-08T12:00:00Z",
  },
  {
    id: "kb5",
    category: "service",
    question: "What services do you offer?",
    answer: "We offer comprehensive dental care including cleanings, exams, fillings, crowns, root canals, extractions, teeth whitening, and Invisalign. We also offer emergency dental services during business hours.",
    active: true,
    updatedAt: "2026-04-08T12:00:00Z",
  },
  {
    id: "kb6",
    category: "prep_instructions",
    question: "How should I prepare for my first visit?",
    answer: "Please arrive 15 minutes early to complete paperwork. Bring your photo ID, insurance card, and a list of current medications. If you have recent dental X-rays, please bring those as well.",
    active: true,
    updatedAt: "2026-04-05T12:00:00Z",
  },
];
