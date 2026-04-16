"use client";

import { Topbar } from "@/components/topbar";
import {
  Phone,
  Calendar,
  PhoneForwarded,
  TrendingUp,
  ArrowUpRight,
  ArrowDownRight,
  Clock,
  AlertTriangle,
} from "lucide-react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { mockCallVolume, mockIntentBreakdown } from "@/lib/mock-data";
import { fetchCalls, type Call } from "@/lib/api/calls";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

/* ─── Stat Card ─── */
function StatCard({
  label,
  value,
  badge,
  badgeColor,
  trend,
  trendUp,
  icon: Icon,
  iconBg,
  iconFg,
  gradient,
}: {
  label: string;
  value: string;
  badge?: string;
  badgeColor?: string;
  trend?: string;
  trendUp?: boolean;
  icon: React.ComponentType<{ className?: string }>;
  iconBg: string;
  iconFg: string;
  gradient?: boolean;
}) {
  return (
    <div
      className={`rounded-2xl p-6 ${
        gradient
          ? "bg-gradient-to-br from-accent-lavender-soft/60 via-white/50 to-accent-cyan-soft/60 backdrop-blur-xl border border-white/40 shadow-raised"
          : "bg-white/40 backdrop-blur-xl border border-white/50 shadow-resting"
      }`}
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-medium text-text-tertiary uppercase tracking-wider">
            {label}
          </p>
          <p className="mt-2 text-3xl font-bold text-text-primary">{value}</p>
          {trend && (
            <div className="mt-1.5 flex items-center gap-1">
              {trendUp ? (
                <ArrowUpRight className="h-3.5 w-3.5 text-state-success" />
              ) : (
                <ArrowDownRight className="h-3.5 w-3.5 text-accent-coral" />
              )}
              <span
                className={`text-xs font-medium ${
                  trendUp ? "text-state-success" : "text-accent-coral"
                }`}
              >
                {trend}
              </span>
            </div>
          )}
        </div>
        <div
          className={`h-10 w-10 rounded-full ${iconBg} flex items-center justify-center`}
        >
          <Icon className={`h-5 w-5 ${iconFg}`} />
        </div>
      </div>
      {badge && (
        <span
          className={`mt-3 inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${badgeColor}`}
        >
          {badge}
        </span>
      )}
    </div>
  );
}

/* ─── Chart Tooltip ─── */
function ChartTooltipContent({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: Array<{ value: number; name: string; color: string }>;
  label?: string;
}) {
  if (!active || !payload) return null;
  return (
    <div className="rounded-xl bg-surface-card shadow-floating px-3 py-2 border border-neutral-200/40">
      <p className="text-xs font-medium text-text-primary mb-1">{label}</p>
      {payload.map((p) => (
        <div key={p.name} className="flex items-center gap-2 text-xs">
          <span
            className="h-2 w-2 rounded-full"
            style={{ background: p.color }}
          />
          <span className="text-text-secondary capitalize">{p.name}:</span>
          <span className="font-medium text-text-primary">{p.value}</span>
        </div>
      ))}
    </div>
  );
}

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

const outcomeStyles: Record<string, string> = {
  resolved: "bg-accent-mint-soft text-state-success",
  escalated: "bg-accent-amber-soft text-accent-amber",
  voicemail: "bg-accent-coral-soft text-accent-coral",
  abandoned: "bg-neutral-150 text-text-tertiary",
};

/* ─── Page ─── */
export default function DashboardPage() {
  const router = useRouter();
  const [recentCalls, setRecentCalls] = useState<Call[]>([]);
  const [loadingCalls, setLoadingCalls] = useState(true);

  useEffect(() => {
    fetchCalls({ page: 1, page_size: 6 })
      .then((res) => setRecentCalls(res.data))
      .catch(() => {})
      .finally(() => setLoadingCalls(false));
  }, []);

  return (
    <>
      <Topbar title="Dashboard" />
      <main className="flex-1 p-8 space-y-6">
        {/* Greeting */}
        <div>
          <h2 className="text-2xl font-semibold text-text-primary">
            Good morning, Dr. Smith
          </h2>
          <p className="text-sm text-text-secondary mt-1">
            Here&apos;s what&apos;s happening at your clinic today.
          </p>
        </div>

        {/* Stat cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <StatCard
            label="Active calls"
            value="3"
            badge="Live"
            badgeColor="bg-accent-mint-soft text-state-success"
            icon={Phone}
            iconBg="bg-accent-mint-soft"
            iconFg="text-state-success"
          />
          <StatCard
            label="Calls today"
            value="47"
            trend="+12% vs yesterday"
            trendUp
            icon={TrendingUp}
            iconBg="bg-accent-blue-soft"
            iconFg="text-accent-blue"
            gradient
          />
          <StatCard
            label="Appointments booked"
            value="23"
            trend="92% confirm rate"
            trendUp
            icon={Calendar}
            iconBg="bg-accent-lavender-soft"
            iconFg="text-accent-lavender"
            gradient
          />
          <StatCard
            label="Escalation rate"
            value="8%"
            badge="Low"
            badgeColor="bg-accent-mint-soft text-state-success"
            trend="-3% vs last week"
            trendUp
            icon={PhoneForwarded}
            iconBg="bg-accent-coral-soft"
            iconFg="text-accent-coral"
          />
        </div>

        {/* Main content: chart + sidebar */}
        <div className="grid lg:grid-cols-3 gap-5">
          {/* Chart */}
          <div className="lg:col-span-2 rounded-2xl bg-white/40 backdrop-blur-xl border border-white/50 p-6 shadow-resting">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-base font-semibold text-text-primary">
                Call volume — last 7 days
              </h3>
              <div className="flex gap-4 text-xs text-text-tertiary">
                <span className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-accent-blue" />
                  Answered
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-accent-coral" />
                  Escalated
                </span>
              </div>
            </div>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={mockCallVolume}>
                  <defs>
                    <linearGradient
                      id="blueGrad"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop
                        offset="0%"
                        stopColor="#2C6FF5"
                        stopOpacity={0.12}
                      />
                      <stop
                        offset="100%"
                        stopColor="#2C6FF5"
                        stopOpacity={0}
                      />
                    </linearGradient>
                    <linearGradient
                      id="coralGrad"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop
                        offset="0%"
                        stopColor="#FF7F73"
                        stopOpacity={0.12}
                      />
                      <stop
                        offset="100%"
                        stopColor="#FF7F73"
                        stopOpacity={0}
                      />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    strokeDasharray="4 4"
                    stroke="#F3F4F6"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="day"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 12, fill: "#9CA3AF" }}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 12, fill: "#9CA3AF" }}
                    width={32}
                  />
                  <Tooltip
                    content={<ChartTooltipContent />}
                    cursor={{ stroke: "#E5E7EB", strokeDasharray: "4 4" }}
                  />
                  <Area
                    type="monotone"
                    dataKey="answered"
                    stroke="#2C6FF5"
                    strokeWidth={2}
                    fill="url(#blueGrad)"
                  />
                  <Area
                    type="monotone"
                    dataKey="escalated"
                    stroke="#FF7F73"
                    strokeWidth={2}
                    fill="url(#coralGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Right column */}
          <div className="space-y-5">
            {/* Top intents */}
            <div className="rounded-2xl bg-white/40 backdrop-blur-xl border border-white/50 p-6 shadow-resting">
              <h3 className="text-sm font-semibold text-text-primary mb-4">
                Top call reasons
              </h3>
              {mockIntentBreakdown.map(({ intent, pct }) => (
                <div key={intent} className="mb-3 last:mb-0">
                  <div className="flex justify-between text-xs mb-1.5">
                    <span className="text-text-secondary">{intent}</span>
                    <span className="font-medium text-text-primary">{pct}%</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-neutral-150">
                    <div
                      className="h-1.5 rounded-full bg-accent-blue transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* Resolution rate */}
            <div className="rounded-2xl bg-gradient-to-br from-accent-lavender-soft/60 via-white/50 to-accent-cyan-soft/60 backdrop-blur-xl border border-white/40 p-6 shadow-raised">
              <p className="text-xs font-medium text-text-tertiary uppercase tracking-wider">
                Resolution rate
              </p>
              <p className="text-4xl font-bold text-text-primary mt-2">92%</p>
              <p className="text-xs text-state-success font-medium mt-1">
                Calls resolved without staff
              </p>
            </div>
          </div>
        </div>

        {/* Recent calls */}
        <div className="rounded-2xl bg-white/40 backdrop-blur-xl border border-white/50 p-6 shadow-resting">
          <div className="flex items-center justify-between mb-5">
            <h3 className="text-base font-semibold text-text-primary">
              Recent calls
            </h3>
            <a
              href="/dashboard/calls"
              className="text-sm font-medium text-accent-blue hover:text-accent-blue/80 transition-colors"
            >
              View all
            </a>
          </div>

          <div className="space-y-1">
            {/* Header */}
            <div className="grid grid-cols-[1fr_1fr_120px_100px_80px] gap-4 px-3 py-2 text-xs font-medium text-text-tertiary uppercase tracking-wider">
              <span>Caller</span>
              <span>Intent</span>
              <span>Time</span>
              <span>Duration</span>
              <span>Outcome</span>
            </div>

            {loadingCalls &&
              Array.from({ length: 4 }).map((_, i) => (
                <div
                  key={i}
                  className="grid grid-cols-[1fr_1fr_120px_100px_80px] gap-4 px-3 py-3 items-center"
                >
                  <div className="flex items-center gap-3">
                    <div className="h-8 w-8 rounded-full bg-neutral-150 animate-pulse" />
                    <div className="space-y-1">
                      <div className="h-3.5 w-24 bg-neutral-150 rounded animate-pulse" />
                      <div className="h-3 w-16 bg-neutral-100 rounded animate-pulse" />
                    </div>
                  </div>
                  <div className="h-3.5 w-28 bg-neutral-150 rounded animate-pulse" />
                  <div className="h-3 w-16 bg-neutral-100 rounded animate-pulse" />
                  <div className="h-3 w-12 bg-neutral-100 rounded animate-pulse" />
                  <div className="h-5 w-14 bg-neutral-100 rounded-full animate-pulse" />
                </div>
              ))}

            {!loadingCalls && recentCalls.length === 0 && (
              <div className="px-3 py-8 text-center text-sm text-text-tertiary">
                No calls yet. Start a test call to see data here.
              </div>
            )}

            {!loadingCalls &&
              recentCalls.map((call) => (
                <div
                  key={call.id}
                  onClick={() => router.push(`/dashboard/calls/${call.id}`)}
                  className="grid grid-cols-[1fr_1fr_120px_100px_80px] gap-4 px-3 py-3 rounded-xl hover:bg-white/60 transition-colors items-center cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <div className={`h-8 w-8 rounded-full flex items-center justify-center text-xs font-medium ${
                      call.is_emergency
                        ? "bg-state-error-soft text-state-error"
                        : "bg-neutral-150 text-text-secondary"
                    }`}>
                      {call.is_emergency ? (
                        <AlertTriangle className="h-3.5 w-3.5" />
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
                      <div className="flex items-center gap-1.5">
                        <p className="text-sm font-medium text-text-primary">
                          {call.caller_name || "Unknown caller"}
                        </p>
                        {call.is_emergency && (
                          <span className="rounded-full px-1.5 py-0.5 text-[9px] font-semibold uppercase bg-state-error-soft text-state-error">
                            {call.emergency_severity === "critical" ? "911" : "Urgent"}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-text-tertiary">
                        {call.caller_phone || "Browser test"}
                      </p>
                    </div>
                  </div>
                  <span className="text-sm text-text-secondary">
                    {call.intent || "—"}
                  </span>
                  <div className="flex items-center gap-1.5 text-xs text-text-tertiary">
                    <Clock className="h-3 w-3" />
                    {formatTime(call.started_at)}
                  </div>
                  <span className="text-sm text-text-secondary">
                    {formatDuration(call.duration_sec)}
                  </span>
                  <span
                    className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${
                      outcomeStyles[call.outcome]
                    }`}
                  >
                    {call.outcome}
                  </span>
                </div>
              ))}
          </div>
        </div>
      </main>
    </>
  );
}
