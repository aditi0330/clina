"use client";

import { Topbar } from "@/components/topbar";
import { fetchCalls, type Call } from "@/lib/api/calls";
import {
  Search,
  Clock,
  Filter,
  PhoneIncoming,
  PhoneForwarded,
  PhoneOff,
  MessageSquare,
  Phone,
  AlertTriangle,
} from "lucide-react";
import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";

/* ─── Helpers ─── */
function formatDuration(sec: number | null) {
  if (sec == null) return "—";
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

const outcomeStyles: Record<string, string> = {
  resolved: "bg-accent-mint-soft text-state-success",
  escalated: "bg-accent-amber-soft text-accent-amber",
  voicemail: "bg-accent-coral-soft text-accent-coral",
  abandoned: "bg-neutral-150 text-text-tertiary",
};

const outcomeIcons: Record<string, React.ComponentType<{ className?: string }>> = {
  resolved: PhoneIncoming,
  escalated: PhoneForwarded,
  voicemail: MessageSquare,
  abandoned: PhoneOff,
};

const filters = ["All", "Resolved", "Escalated", "Voicemail", "Emergency"];
const PAGE_SIZE = 20;

export default function CallLogPage() {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState("All");
  const [calls, setCalls] = useState<Call[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadCalls = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const isEmergencyFilter = activeFilter === "Emergency";
      const outcome =
        activeFilter === "All" || isEmergencyFilter
          ? undefined
          : activeFilter.toLowerCase();
      const result = await fetchCalls({
        page,
        page_size: PAGE_SIZE,
        outcome,
        search: search || undefined,
        is_emergency: isEmergencyFilter ? true : undefined,
      });
      setCalls(result.data);
      setTotal(result.meta.total);
    } catch (e) {
      setError("Unable to load calls. Is the backend running?");
    } finally {
      setLoading(false);
    }
  }, [page, activeFilter, search]);

  useEffect(() => {
    loadCalls();
  }, [loadCalls]);

  // Reset page when filter or search changes
  useEffect(() => {
    setPage(1);
  }, [activeFilter, search]);

  const totalPages = Math.ceil(total / PAGE_SIZE);

  return (
    <>
      <Topbar title="Call log" />
      <main className="flex-1 p-8 space-y-6">
        {/* Filters row */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
          {/* Search */}
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-tertiary" />
            <input
              type="text"
              placeholder="Search by name, phone, or intent..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-full bg-white/40 backdrop-blur-xl border border-white/50 pl-9 pr-4 py-2.5 text-sm text-text-primary placeholder:text-text-tertiary outline-none focus:ring-2 focus:ring-accent-blue/30 transition-shadow shadow-resting"
            />
          </div>

          {/* Filter chips */}
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-text-tertiary" />
            {filters.map((f) => (
              <button
                key={f}
                onClick={() => setActiveFilter(f)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                  activeFilter === f
                    ? "bg-accent-blue text-text-inverse"
                    : "bg-white/40 backdrop-blur-sm border border-white/40 text-text-secondary hover:bg-white/60 shadow-resting"
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        {/* Call list */}
        <div className="rounded-2xl bg-white/40 backdrop-blur-xl border border-white/50 shadow-resting overflow-hidden">
          {/* Header */}
          <div className="grid grid-cols-[1fr_1fr_140px_100px_100px_80px] gap-4 px-6 py-3 border-b border-neutral-100 text-xs font-medium text-text-tertiary uppercase tracking-wider">
            <span>Caller</span>
            <span>Intent</span>
            <span>Date & time</span>
            <span>Duration</span>
            <span>Direction</span>
            <span>Outcome</span>
          </div>

          {/* Loading skeleton */}
          {loading && (
            <div className="divide-y divide-neutral-50">
              {Array.from({ length: 5 }).map((_, i) => (
                <div
                  key={i}
                  className="grid grid-cols-[1fr_1fr_140px_100px_100px_80px] gap-4 px-6 py-4 items-center"
                >
                  <div className="flex items-center gap-3">
                    <div className="h-9 w-9 rounded-full bg-neutral-150 animate-pulse" />
                    <div className="space-y-1.5">
                      <div className="h-3.5 w-28 bg-neutral-150 rounded animate-pulse" />
                      <div className="h-3 w-20 bg-neutral-100 rounded animate-pulse" />
                    </div>
                  </div>
                  <div className="h-3.5 w-32 bg-neutral-150 rounded animate-pulse" />
                  <div className="h-3 w-20 bg-neutral-100 rounded animate-pulse" />
                  <div className="h-3 w-12 bg-neutral-100 rounded animate-pulse" />
                  <div className="h-3 w-16 bg-neutral-100 rounded animate-pulse" />
                  <div className="h-5 w-16 bg-neutral-100 rounded-full animate-pulse" />
                </div>
              ))}
            </div>
          )}

          {/* Error */}
          {!loading && error && (
            <div className="px-6 py-16 text-center">
              <p className="text-sm text-state-error">{error}</p>
              <button
                onClick={loadCalls}
                className="mt-3 text-sm text-accent-blue hover:underline"
              >
                Try again
              </button>
            </div>
          )}

          {/* Empty state */}
          {!loading && !error && calls.length === 0 && (
            <div className="px-6 py-16 text-center">
              <div className="h-12 w-12 rounded-full bg-accent-blue-soft flex items-center justify-center mx-auto mb-3">
                <Phone className="h-5 w-5 text-accent-blue" />
              </div>
              <p className="text-sm font-medium text-text-primary">
                No calls yet
              </p>
              <p className="text-xs text-text-tertiary mt-1">
                Start a test call to see data here.
              </p>
              <button
                onClick={() => router.push("/dashboard/test-call")}
                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-accent-blue px-4 py-2 text-sm font-medium text-text-inverse hover:bg-accent-blue/90 transition-colors shadow-raised"
              >
                Start test call
              </button>
            </div>
          )}

          {/* Rows */}
          {!loading &&
            !error &&
            calls.map((call) => {
              const OutcomeIcon = outcomeIcons[call.outcome] || PhoneIncoming;
              return (
                <div
                  key={call.id}
                  onClick={() => router.push(`/dashboard/calls/${call.id}`)}
                  className="grid grid-cols-[1fr_1fr_140px_100px_100px_80px] gap-4 px-6 py-4 border-b border-neutral-50 hover:bg-white/60 transition-colors items-center cursor-pointer"
                >
                  {/* Caller */}
                  <div className="flex items-center gap-3">
                    <div className={`h-9 w-9 rounded-full flex items-center justify-center text-xs font-medium ${
                      call.is_emergency
                        ? "bg-state-error-soft text-state-error"
                        : "bg-neutral-150 text-text-secondary"
                    }`}>
                      {call.is_emergency ? (
                        <AlertTriangle className="h-4 w-4" />
                      ) : call.caller_name ? (
                        call.caller_name
                          .split(" ")
                          .map((n) => n[0])
                          .join("")
                      ) : (
                        "?"
                      )}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-medium text-text-primary">
                          {call.caller_name || "Unknown caller"}
                        </p>
                        {call.is_emergency && (
                          <span className="rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider bg-state-error-soft text-state-error">
                            {call.emergency_severity === "critical" ? "Emergency" : "Urgent"}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-text-tertiary">
                        {call.caller_phone || "Browser test"}
                      </p>
                    </div>
                  </div>

                  {/* Intent */}
                  <span className="text-sm text-text-secondary">
                    {call.intent || "—"}
                  </span>

                  {/* Date & time */}
                  <div className="text-xs text-text-tertiary">
                    <div className="flex items-center gap-1.5">
                      <Clock className="h-3 w-3" />
                      {formatTime(call.started_at)}
                    </div>
                    <p className="mt-0.5">{formatDate(call.started_at)}</p>
                  </div>

                  {/* Duration */}
                  <span className="text-sm text-text-secondary">
                    {formatDuration(call.duration_sec)}
                  </span>

                  {/* Direction */}
                  <span className="text-xs text-text-tertiary capitalize flex items-center gap-1.5">
                    <OutcomeIcon className="h-3.5 w-3.5" />
                    {call.direction}
                  </span>

                  {/* Outcome */}
                  <span
                    className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${
                      outcomeStyles[call.outcome]
                    }`}
                  >
                    {call.outcome}
                  </span>
                </div>
              );
            })}
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between text-sm text-text-tertiary">
          <span>
            {total > 0
              ? `Showing ${(page - 1) * PAGE_SIZE + 1}–${Math.min(page * PAGE_SIZE, total)} of ${total} calls`
              : "No calls"}
          </span>
          <div className="flex gap-2">
            <button
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="rounded-lg bg-white/40 backdrop-blur-sm border border-white/40 px-3 py-1.5 text-xs font-medium text-text-secondary shadow-resting hover:bg-white/60 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Previous
            </button>
            <button
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="rounded-lg bg-white/40 backdrop-blur-sm border border-white/40 px-3 py-1.5 text-xs font-medium text-text-secondary shadow-resting hover:bg-white/60 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Next
            </button>
          </div>
        </div>
      </main>
    </>
  );
}
