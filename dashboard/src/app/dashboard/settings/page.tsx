"use client";

import { Topbar } from "@/components/topbar";
import { useState, useEffect, useCallback } from "react";
import {
  fetchSettings,
  updateSettings,
  type ClinicSettingsData,
  type Provider,
  type DayHours,
} from "@/lib/api/settings";
import {
  Building2,
  Users,
  Clock,
  Shield,
  Mic,
  CalendarCog,
  Loader2,
  Check,
  Plus,
  Trash2,
  X,
} from "lucide-react";

/* ─── Types ─── */
type SettingsTab =
  | "general"
  | "providers"
  | "hours"
  | "insurance"
  | "voice"
  | "scheduling";

const tabs: {
  key: SettingsTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { key: "general", label: "General", icon: Building2 },
  { key: "providers", label: "Providers", icon: Users },
  { key: "hours", label: "Office hours", icon: Clock },
  { key: "insurance", label: "Insurance", icon: Shield },
  { key: "voice", label: "Voice & greeting", icon: Mic },
  { key: "scheduling", label: "Scheduling rules", icon: CalendarCog },
];

/* ─── Field Components ─── */
function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className="block text-xs font-medium text-text-secondary mb-1.5">
        {label}
      </label>
      {children}
    </div>
  );
}

const inputClass =
  "w-full rounded-[10px] border border-white/50 bg-white/30 backdrop-blur-sm px-3.5 py-2.5 text-sm text-text-primary placeholder:text-text-tertiary outline-none focus:border-accent-blue/40 focus:ring-2 focus:ring-accent-blue/20 transition-shadow";

const selectClass =
  "w-full rounded-[10px] border border-white/50 bg-white/30 backdrop-blur-sm px-3.5 py-2.5 text-sm text-text-primary outline-none focus:border-accent-blue/40 focus:ring-2 focus:ring-accent-blue/20 transition-shadow appearance-none";

/* ─── Tab Content Components ─── */
function GeneralTab({
  data,
  onChange,
}: {
  data: ClinicSettingsData;
  onChange: (d: ClinicSettingsData) => void;
}) {
  const g = data.general;
  const set = (field: string, value: string) =>
    onChange({ ...data, general: { ...g, [field]: value } });

  return (
    <div className="space-y-5">
      <div className="grid sm:grid-cols-2 gap-5">
        <Field label="Clinic name">
          <input className={inputClass} value={g.clinic_name} onChange={(e) => set("clinic_name", e.target.value)} />
        </Field>
        <Field label="Specialty">
          <select className={selectClass} value={g.specialty} onChange={(e) => set("specialty", e.target.value)}>
            {["Dental", "Primary care", "Dermatology", "Ophthalmology", "Chiropractic", "Other"].map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
        </Field>
      </div>
      <div className="grid sm:grid-cols-2 gap-5">
        <Field label="Phone number">
          <input className={inputClass} type="tel" value={g.phone} onChange={(e) => set("phone", e.target.value)} />
        </Field>
        <Field label="Timezone">
          <select className={selectClass} value={g.timezone} onChange={(e) => set("timezone", e.target.value)}>
            {["America/New_York", "America/Chicago", "America/Denver", "America/Los_Angeles"].map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
        </Field>
      </div>
      <Field label="Address">
        <input className={inputClass} value={g.address} onChange={(e) => set("address", e.target.value)} />
      </Field>
    </div>
  );
}

function ProvidersTab({
  data,
  onChange,
}: {
  data: ClinicSettingsData;
  onChange: (d: ClinicSettingsData) => void;
}) {
  const [editing, setEditing] = useState<number | "new" | null>(null);
  const [form, setForm] = useState<Provider>({ name: "", specialty: "", days: "" });

  function startEdit(idx: number) {
    setForm({ ...data.providers[idx] });
    setEditing(idx);
  }

  function startAdd() {
    setForm({ name: "", specialty: "", days: "" });
    setEditing("new");
  }

  function save() {
    if (!form.name.trim()) return;
    const updated = [...data.providers];
    if (editing === "new") {
      updated.push(form);
    } else if (typeof editing === "number") {
      updated[editing] = form;
    }
    onChange({ ...data, providers: updated });
    setEditing(null);
  }

  function remove(idx: number) {
    onChange({ ...data, providers: data.providers.filter((_, i) => i !== idx) });
  }

  return (
    <div className="space-y-4">
      {data.providers.map((p, i) => (
        <div
          key={i}
          className="rounded-xl bg-white/30 backdrop-blur-sm border border-white/40 p-4 flex items-center justify-between"
        >
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-full bg-accent-lavender-soft flex items-center justify-center text-sm font-semibold text-accent-lavender">
              {p.name.replace(/Dr\.\s?/, "").split(" ").map((n) => n[0]).join("")}
            </div>
            <div>
              <p className="text-sm font-medium text-text-primary">{p.name}</p>
              <p className="text-xs text-text-tertiary">{p.specialty} · {p.days}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => startEdit(i)} className="text-xs font-medium text-accent-blue hover:text-accent-blue/80 transition-colors">
              Edit
            </button>
            <button onClick={() => remove(i)} className="h-7 w-7 rounded-lg hover:bg-state-error-soft flex items-center justify-center transition-colors group">
              <Trash2 className="h-3.5 w-3.5 text-text-tertiary group-hover:text-state-error" />
            </button>
          </div>
        </div>
      ))}

      {editing !== null && (
        <div className="rounded-xl bg-white/40 backdrop-blur-sm border border-accent-blue/30 p-4 space-y-3">
          <div className="grid sm:grid-cols-3 gap-3">
            <Field label="Name">
              <input className={inputClass} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Dr. Jane Doe" />
            </Field>
            <Field label="Specialty">
              <input className={inputClass} value={form.specialty} onChange={(e) => setForm({ ...form, specialty: e.target.value })} placeholder="General Dentistry" />
            </Field>
            <Field label="Days">
              <input className={inputClass} value={form.days} onChange={(e) => setForm({ ...form, days: e.target.value })} placeholder="Mon–Fri" />
            </Field>
          </div>
          <div className="flex justify-end gap-2">
            <button onClick={() => setEditing(null)} className="rounded-lg px-3 py-1.5 text-xs font-medium text-text-secondary hover:bg-neutral-100 transition-colors">
              Cancel
            </button>
            <button onClick={save} className="rounded-lg bg-accent-blue px-3 py-1.5 text-xs font-medium text-text-inverse hover:bg-accent-blue/90 transition-colors">
              {editing === "new" ? "Add" : "Save"}
            </button>
          </div>
        </div>
      )}

      {editing === null && (
        <button
          onClick={startAdd}
          className="w-full rounded-xl border-2 border-dashed border-neutral-200 py-3 text-sm font-medium text-text-tertiary hover:border-accent-blue/40 hover:text-accent-blue transition-colors"
        >
          + Add provider
        </button>
      )}
    </div>
  );
}

function HoursTab({
  data,
  onChange,
}: {
  data: ClinicSettingsData;
  onChange: (d: ClinicSettingsData) => void;
}) {
  const dayKeys = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"] as const;

  function setDay(day: string, patch: Partial<DayHours>) {
    onChange({
      ...data,
      hours: {
        ...data.hours,
        [day]: { ...data.hours[day as keyof typeof data.hours], ...patch },
      },
    });
  }

  return (
    <div className="space-y-2">
      {dayKeys.map((day) => {
        const d = data.hours[day];
        return (
          <div
            key={day}
            className={`rounded-xl p-4 flex items-center gap-4 ${
              d.enabled
                ? "bg-white/30 backdrop-blur-sm border border-white/40"
                : "bg-white/15 backdrop-blur-sm border border-white/20 opacity-60"
            }`}
          >
            <div className="w-28">
              <p className="text-sm font-medium text-text-primary capitalize">{day}</p>
            </div>
            {d.enabled ? (
              <>
                <input
                  type="text"
                  value={d.open}
                  onChange={(e) => setDay(day, { open: e.target.value })}
                  className="w-28 rounded-lg border border-white/50 bg-white/30 backdrop-blur-sm px-3 py-1.5 text-sm text-text-primary text-center outline-none focus:border-accent-blue/40 focus:ring-2 focus:ring-accent-blue/20"
                />
                <span className="text-xs text-text-tertiary">to</span>
                <input
                  type="text"
                  value={d.close}
                  onChange={(e) => setDay(day, { close: e.target.value })}
                  className="w-28 rounded-lg border border-white/50 bg-white/30 backdrop-blur-sm px-3 py-1.5 text-sm text-text-primary text-center outline-none focus:border-accent-blue/40 focus:ring-2 focus:ring-accent-blue/20"
                />
              </>
            ) : (
              <span className="text-sm text-text-tertiary">Closed</span>
            )}
            <div className="ml-auto">
              <button
                type="button"
                onClick={() => setDay(day, { enabled: !d.enabled })}
                className={`h-6 w-11 rounded-full transition-colors relative ${
                  d.enabled ? "bg-accent-blue" : "bg-neutral-300"
                }`}
              >
                <span
                  className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow-resting transition-transform ${
                    d.enabled ? "left-[22px]" : "left-0.5"
                  }`}
                />
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function InsuranceTab({
  data,
  onChange,
}: {
  data: ClinicSettingsData;
  onChange: (d: ClinicSettingsData) => void;
}) {
  const allPlans = [
    "Aetna", "Blue Cross Blue Shield", "Cigna", "Delta Dental",
    "MetLife", "United Healthcare", "Guardian", "Humana",
  ];
  const [customPlan, setCustomPlan] = useState("");
  const [showCustom, setShowCustom] = useState(false);

  // Combine standard + any custom plans already in settings
  const allDisplayed = [...new Set([...allPlans, ...data.insurance])];

  function toggle(plan: string) {
    const current = data.insurance;
    const updated = current.includes(plan)
      ? current.filter((p) => p !== plan)
      : [...current, plan];
    onChange({ ...data, insurance: updated });
  }

  function addCustom() {
    if (customPlan.trim() && !data.insurance.includes(customPlan.trim())) {
      onChange({ ...data, insurance: [...data.insurance, customPlan.trim()] });
    }
    setCustomPlan("");
    setShowCustom(false);
  }

  return (
    <div>
      <p className="text-sm text-text-secondary mb-4">
        Select the insurance plans your clinic accepts. The AI will reference
        this list when patients ask about coverage.
      </p>
      <div className="grid sm:grid-cols-2 gap-3">
        {allDisplayed.map((plan) => (
          <label
            key={plan}
            className="flex items-center gap-3 rounded-xl bg-white/30 backdrop-blur-sm border border-white/40 p-3.5 cursor-pointer hover:bg-white/50 transition-colors"
          >
            <input
              type="checkbox"
              checked={data.insurance.includes(plan)}
              onChange={() => toggle(plan)}
              className="h-4 w-4 rounded border-neutral-300 text-accent-blue focus:ring-accent-blue/30"
            />
            <span className="text-sm text-text-primary">{plan}</span>
          </label>
        ))}
      </div>
      {showCustom ? (
        <div className="mt-4 flex items-center gap-2">
          <input
            className={inputClass + " max-w-xs"}
            value={customPlan}
            onChange={(e) => setCustomPlan(e.target.value)}
            placeholder="Plan name"
            onKeyDown={(e) => e.key === "Enter" && addCustom()}
          />
          <button onClick={addCustom} className="rounded-lg bg-accent-blue px-3 py-2 text-xs font-medium text-text-inverse">
            Add
          </button>
          <button onClick={() => setShowCustom(false)} className="rounded-lg px-3 py-2 text-xs font-medium text-text-secondary hover:bg-neutral-100">
            Cancel
          </button>
        </div>
      ) : (
        <button
          onClick={() => setShowCustom(true)}
          className="mt-4 text-sm font-medium text-accent-blue hover:text-accent-blue/80 transition-colors"
        >
          + Add custom plan
        </button>
      )}
    </div>
  );
}

function VoiceTab({
  data,
  onChange,
}: {
  data: ClinicSettingsData;
  onChange: (d: ClinicSettingsData) => void;
}) {
  const v = data.voice;
  const set = (field: string, value: string) =>
    onChange({ ...data, voice: { ...v, [field]: value } });

  return (
    <div className="space-y-5">
      <Field label="AI voice">
        <select className={selectClass} value={v.voice_name} onChange={(e) => set("voice_name", e.target.value)}>
          {[
            "Jessica (Female, Warm)",
            "Sophia (Female, Professional)",
            "Emma (Female, Friendly)",
            "James (Male, Professional)",
            "Michael (Male, Calm)",
          ].map((o) => (
            <option key={o}>{o}</option>
          ))}
        </select>
      </Field>
      <Field label="Greeting message">
        <textarea
          className={inputClass + " resize-none"}
          rows={3}
          value={v.greeting}
          onChange={(e) => set("greeting", e.target.value)}
        />
      </Field>
      <Field label="After-hours message">
        <textarea
          className={inputClass + " resize-none"}
          rows={3}
          value={v.after_hours_message}
          onChange={(e) => set("after_hours_message", e.target.value)}
        />
      </Field>
      <Field label="Language">
        <select className={selectClass} value={v.language} onChange={(e) => set("language", e.target.value)}>
          {["English", "English + Spanish"].map((o) => (
            <option key={o}>{o}</option>
          ))}
        </select>
      </Field>
    </div>
  );
}

function SchedulingTab({
  data,
  onChange,
}: {
  data: ClinicSettingsData;
  onChange: (d: ClinicSettingsData) => void;
}) {
  const s = data.scheduling;
  const set = (field: string, value: string) =>
    onChange({ ...data, scheduling: { ...s, [field]: value } });

  return (
    <div className="space-y-5">
      <div className="grid sm:grid-cols-2 gap-5">
        <Field label="New patient appointment duration">
          <select className={selectClass} value={s.new_patient_duration} onChange={(e) => set("new_patient_duration", e.target.value)}>
            {["30 minutes", "45 minutes", "60 minutes", "90 minutes"].map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
        </Field>
        <Field label="Returning patient appointment duration">
          <select className={selectClass} value={s.returning_patient_duration} onChange={(e) => set("returning_patient_duration", e.target.value)}>
            {["15 minutes", "20 minutes", "30 minutes", "45 minutes"].map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
        </Field>
      </div>
      <div className="grid sm:grid-cols-2 gap-5">
        <Field label="Minimum scheduling lead time">
          <select className={selectClass} value={s.min_lead_time} onChange={(e) => set("min_lead_time", e.target.value)}>
            {["1 hour", "2 hours", "4 hours", "24 hours"].map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
        </Field>
        <Field label="Maximum advance booking window">
          <select className={selectClass} value={s.max_advance_booking} onChange={(e) => set("max_advance_booking", e.target.value)}>
            {["4 weeks", "8 weeks", "12 weeks", "26 weeks"].map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
        </Field>
      </div>
      <Field label="Buffer time between appointments">
        <select className={selectClass} value={s.buffer_time} onChange={(e) => set("buffer_time", e.target.value)}>
          {["0 minutes", "5 minutes", "10 minutes", "15 minutes"].map((o) => (
            <option key={o}>{o}</option>
          ))}
        </select>
      </Field>
    </div>
  );
}

/* ─── Page ─── */
export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState<SettingsTab>("general");
  const [data, setData] = useState<ClinicSettingsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const loadSettings = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchSettings();
      setData(result.data.settings);
    } catch {
      setError("Unable to load settings. Is the backend running?");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  async function handleSave() {
    if (!data) return;
    setSaving(true);
    setSaved(false);
    setError(null);
    try {
      const result = await updateSettings(data);
      setData(result.data.settings);
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch {
      setError("Failed to save settings. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  function renderContent() {
    if (!data) return null;
    const props = { data, onChange: setData };
    switch (activeTab) {
      case "general": return <GeneralTab {...props} />;
      case "providers": return <ProvidersTab {...props} />;
      case "hours": return <HoursTab {...props} />;
      case "insurance": return <InsuranceTab {...props} />;
      case "voice": return <VoiceTab {...props} />;
      case "scheduling": return <SchedulingTab {...props} />;
    }
  }

  return (
    <>
      <Topbar title="Clinic settings" />
      <main className="flex-1 p-8">
        {/* Loading */}
        {loading && (
          <div className="grid lg:grid-cols-[220px_1fr] gap-6">
            <div className="space-y-2">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="h-10 bg-neutral-100 rounded-xl animate-pulse" />
              ))}
            </div>
            <div className="rounded-2xl bg-white/40 backdrop-blur-xl border border-white/50 p-8 shadow-resting">
              <div className="space-y-5">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="h-12 bg-neutral-100 rounded-xl animate-pulse" />
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Error */}
        {!loading && error && !data && (
          <div className="rounded-2xl bg-white/40 backdrop-blur-xl border border-white/50 shadow-resting px-6 py-16 text-center">
            <p className="text-sm text-state-error">{error}</p>
            <button onClick={loadSettings} className="mt-3 text-sm text-accent-blue hover:underline">
              Try again
            </button>
          </div>
        )}

        {/* Settings */}
        {!loading && data && (
          <div className="grid lg:grid-cols-[220px_1fr] gap-6">
            {/* Left sub-nav */}
            <nav className="space-y-1">
              {tabs.map(({ key, label, icon: Icon }) => (
                <button
                  key={key}
                  onClick={() => setActiveTab(key)}
                  className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors text-left ${
                    activeTab === key
                      ? "bg-accent-blue-soft text-accent-blue"
                      : "text-text-secondary hover:bg-neutral-50 hover:text-text-primary"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {label}
                </button>
              ))}
            </nav>

            {/* Content */}
            <div className="rounded-2xl bg-white/40 backdrop-blur-xl border border-white/50 p-8 shadow-resting">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-lg font-semibold text-text-primary capitalize">
                  {tabs.find((t) => t.key === activeTab)?.label}
                </h2>
                <div className="flex items-center gap-3">
                  {error && data && (
                    <span className="text-xs text-state-error">{error}</span>
                  )}
                  {saved && (
                    <span className="flex items-center gap-1 text-xs text-state-success font-medium">
                      <Check className="h-3.5 w-3.5" />
                      Saved
                    </span>
                  )}
                  <button
                    onClick={handleSave}
                    disabled={saving}
                    className="inline-flex items-center gap-2 rounded-xl bg-accent-blue px-5 py-2 text-sm font-medium text-text-inverse hover:bg-accent-blue/90 transition-colors disabled:opacity-60"
                  >
                    {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                    Save changes
                  </button>
                </div>
              </div>
              {renderContent()}
            </div>
          </div>
        )}
      </main>
    </>
  );
}
