import { apiFetch } from "./client";

export type Call = {
  id: string;
  caller_phone: string | null;
  caller_name: string | null;
  direction: "inbound" | "outbound";
  intent: string | null;
  outcome: "resolved" | "escalated" | "voicemail" | "abandoned";
  duration_sec: number | null;
  started_at: string;
  ended_at: string | null;
  correlation_id: string;
  is_emergency: boolean;
  emergency_severity: string | null;
  created_at: string;
};

export type TranscriptSegment = {
  id: string;
  call_id: string;
  role: "user" | "assistant" | "system";
  content: string;
  latency_ms: number | null;
  seq: number;
  created_at: string;
};

export type CallDetail = Call & { segments: TranscriptSegment[] };

export type PaginationMeta = {
  total: number;
  page: number;
  page_size: number;
};

export async function fetchCalls(params?: {
  page?: number;
  page_size?: number;
  outcome?: string;
  search?: string;
  is_emergency?: boolean;
}): Promise<{ data: Call[]; meta: PaginationMeta }> {
  const query = new URLSearchParams();
  if (params?.page) query.set("page", String(params.page));
  if (params?.page_size) query.set("page_size", String(params.page_size));
  if (params?.outcome) query.set("outcome", params.outcome);
  if (params?.search) query.set("search", params.search);
  if (params?.is_emergency !== undefined) query.set("is_emergency", String(params.is_emergency));
  const qs = query.toString();
  return apiFetch(`/api/v1/calls${qs ? `?${qs}` : ""}`);
}

export async function fetchCall(
  id: string
): Promise<{ data: CallDetail }> {
  return apiFetch(`/api/v1/calls/${id}`);
}
