"use client";

import { Topbar } from "@/components/topbar";
import { fetchCall, type CallDetail } from "@/lib/api/calls";
import {
  ArrowLeft,
  Clock,
  Phone,
  PhoneIncoming,
  PhoneForwarded,
  Zap,
  Bot,
  User,
  AlertTriangle,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";

function formatDuration(sec: number | null) {
  if (sec == null) return "—";
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

function formatDateTime(iso: string) {
  const d = new Date(iso);
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

const outcomeStyles: Record<string, string> = {
  resolved: "bg-accent-mint-soft text-state-success",
  escalated: "bg-accent-amber-soft text-accent-amber",
  voicemail: "bg-accent-coral-soft text-accent-coral",
  abandoned: "bg-neutral-150 text-text-tertiary",
};

export default function CallDetailPage() {
  const router = useRouter();
  const params = useParams();
  const callId = params.id as string;

  const [call, setCall] = useState<CallDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const result = await fetchCall(callId);
        setCall(result.data);
      } catch {
        setError("Call not found");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [callId]);

  return (
    <>
      <Topbar title="Call details" />
      <main className="flex-1 p-8 space-y-6 max-w-4xl">
        {/* Back link */}
        <button
          onClick={() => router.push("/dashboard/calls")}
          className="inline-flex items-center gap-1.5 text-sm text-text-secondary hover:text-text-primary transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to call log
        </button>

        {/* Loading skeleton */}
        {loading && (
          <div className="space-y-6">
            <div className="rounded-2xl bg-white/40 backdrop-blur-xl border border-white/50 shadow-resting p-6">
              <div className="h-5 w-48 bg-neutral-150 rounded animate-pulse mb-4" />
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="space-y-2">
                    <div className="h-3 w-16 bg-neutral-100 rounded animate-pulse" />
                    <div className="h-4 w-24 bg-neutral-150 rounded animate-pulse" />
                  </div>
                ))}
              </div>
            </div>
            <div className="rounded-2xl bg-white/40 backdrop-blur-xl border border-white/50 shadow-resting p-6 space-y-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="flex gap-3">
                  <div className="h-8 w-8 rounded-full bg-neutral-150 animate-pulse shrink-0" />
                  <div className="h-12 w-2/3 bg-neutral-100 rounded-xl animate-pulse" />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Error */}
        {!loading && error && (
          <div className="rounded-2xl bg-white/40 backdrop-blur-xl border border-white/50 shadow-resting p-16 text-center">
            <p className="text-sm text-state-error">{error}</p>
            <button
              onClick={() => router.push("/dashboard/calls")}
              className="mt-3 text-sm text-accent-blue hover:underline"
            >
              Back to call log
            </button>
          </div>
        )}

        {/* Call detail */}
        {!loading && call && (
          <>
            {/* Emergency banner */}
            {call.is_emergency && (
              <div className={`rounded-2xl p-4 flex items-center gap-3 ${
                call.emergency_severity === "critical"
                  ? "bg-state-error-soft border border-state-error/20"
                  : "bg-accent-amber-soft border border-accent-amber/20"
              }`}>
                <AlertTriangle className={`h-5 w-5 shrink-0 ${
                  call.emergency_severity === "critical"
                    ? "text-state-error"
                    : "text-accent-amber"
                }`} />
                <div>
                  <p className={`text-sm font-semibold ${
                    call.emergency_severity === "critical"
                      ? "text-state-error"
                      : "text-accent-amber"
                  }`}>
                    {call.emergency_severity === "critical"
                      ? "Emergency call — 911 guidance provided"
                      : "Urgent call — immediate attention requested"}
                  </p>
                  <p className="text-xs text-text-secondary mt-0.5">
                    Emergency was detected automatically and a scripted safety response was delivered.
                  </p>
                </div>
              </div>
            )}

            {/* Metadata card */}
            <div className="rounded-2xl bg-white/40 backdrop-blur-xl border border-white/50 shadow-resting p-6">
              <div className="flex items-center gap-3 mb-4">
                <div className={`h-10 w-10 rounded-full flex items-center justify-center ${
                  call.is_emergency
                    ? "bg-state-error-soft"
                    : "bg-accent-blue-soft"
                }`}>
                  {call.is_emergency ? (
                    <AlertTriangle className="h-5 w-5 text-state-error" />
                  ) : (
                    <Phone className="h-5 w-5 text-accent-blue" />
                  )}
                </div>
                <div>
                  <p className="text-sm font-semibold text-text-primary">
                    {call.caller_name || "Unknown caller"}
                  </p>
                  <p className="text-xs text-text-tertiary">
                    {call.caller_phone || "Browser test call"}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
                <div>
                  <p className="text-xs text-text-tertiary">Started</p>
                  <p className="text-sm font-medium text-text-primary mt-0.5">
                    {formatDateTime(call.started_at)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-text-tertiary">Duration</p>
                  <p className="text-sm font-medium text-text-primary mt-0.5 flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5 text-text-tertiary" />
                    {formatDuration(call.duration_sec)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-text-tertiary">Direction</p>
                  <p className="text-sm font-medium text-text-primary mt-0.5 flex items-center gap-1 capitalize">
                    {call.direction === "inbound" ? (
                      <PhoneIncoming className="h-3.5 w-3.5 text-text-tertiary" />
                    ) : (
                      <PhoneForwarded className="h-3.5 w-3.5 text-text-tertiary" />
                    )}
                    {call.direction}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-text-tertiary">Intent</p>
                  <p className="text-sm font-medium text-text-primary mt-0.5">
                    {call.intent || "—"}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-text-tertiary">Outcome</p>
                  <span
                    className={`inline-block mt-0.5 rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${
                      outcomeStyles[call.outcome]
                    }`}
                  >
                    {call.outcome}
                  </span>
                </div>
              </div>
            </div>

            {/* Transcript */}
            <div className="rounded-2xl bg-white/40 backdrop-blur-xl border border-white/50 shadow-resting p-6">
              <h2 className="text-sm font-semibold text-text-primary mb-4">
                Transcript
              </h2>

              {call.segments.length === 0 ? (
                <p className="text-sm text-text-tertiary text-center py-8">
                  No transcript segments recorded.
                </p>
              ) : (
                <div className="space-y-3">
                  {call.segments.map((seg) => (
                    <div
                      key={seg.id}
                      className={`flex gap-3 ${
                        seg.role === "user" ? "" : "flex-row-reverse"
                      }`}
                    >
                      {/* Avatar */}
                      <div
                        className={`h-8 w-8 rounded-full flex items-center justify-center shrink-0 ${
                          seg.role === "user"
                            ? "bg-neutral-150"
                            : "bg-accent-blue-soft"
                        }`}
                      >
                        {seg.role === "user" ? (
                          <User className="h-4 w-4 text-text-tertiary" />
                        ) : (
                          <Bot className="h-4 w-4 text-accent-blue" />
                        )}
                      </div>

                      {/* Bubble */}
                      <div
                        className={`max-w-[75%] rounded-2xl px-4 py-2.5 ${
                          seg.role === "user"
                            ? "bg-neutral-100 text-text-primary"
                            : "bg-accent-blue-soft text-text-primary"
                        }`}
                      >
                        <p className="text-sm">{seg.content}</p>
                        {seg.latency_ms != null && (
                          <span className="inline-flex items-center gap-0.5 mt-1 text-[10px] text-text-tertiary">
                            <Zap className="h-2.5 w-2.5" />
                            {seg.latency_ms}ms
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </main>
    </>
  );
}
