"use client";

import { Topbar } from "@/components/topbar";
import {
  fetchKnowledgeEntries,
  createKnowledgeEntry,
  updateKnowledgeEntry,
  deleteKnowledgeEntry,
  type KnowledgeEntry,
  type KnowledgeCategory,
} from "@/lib/api/knowledge";
import {
  Search,
  Plus,
  Pencil,
  Trash2,
  HelpCircle,
  FileText,
  Briefcase,
  ClipboardList,
  X,
  BookOpen,
  Loader2,
} from "lucide-react";
import { useState, useEffect, useCallback } from "react";

/* ─── Category config ─── */
const categoryConfig: Record<
  string,
  {
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    bg: string;
    fg: string;
  }
> = {
  faq: {
    label: "FAQ",
    icon: HelpCircle,
    bg: "bg-accent-blue-soft",
    fg: "text-accent-blue",
  },
  policy: {
    label: "Policy",
    icon: FileText,
    bg: "bg-accent-amber-soft",
    fg: "text-accent-amber",
  },
  service: {
    label: "Service",
    icon: Briefcase,
    bg: "bg-accent-lavender-soft",
    fg: "text-accent-lavender",
  },
  prep_instructions: {
    label: "Prep",
    icon: ClipboardList,
    bg: "bg-accent-mint-soft",
    fg: "text-accent-mint",
  },
};

const categoryFilters = ["All", "FAQ", "Policy", "Service", "Prep"];
const categoryFilterMap: Record<string, string | undefined> = {
  All: undefined,
  FAQ: "faq",
  Policy: "policy",
  Service: "service",
  Prep: "prep_instructions",
};

const categoryOptions: { value: KnowledgeCategory; label: string }[] = [
  { value: "faq", label: "FAQ" },
  { value: "policy", label: "Policy" },
  { value: "service", label: "Service" },
  { value: "prep_instructions", label: "Prep Instructions" },
];

/* ─── Entry Form Modal ─── */
function EntryModal({
  entry,
  onClose,
  onSaved,
}: {
  entry?: KnowledgeEntry;
  onClose: () => void;
  onSaved: () => void;
}) {
  const isEdit = !!entry;
  const [category, setCategory] = useState<KnowledgeCategory>(
    entry?.category || "faq"
  );
  const [question, setQuestion] = useState(entry?.question || "");
  const [answer, setAnswer] = useState(entry?.answer || "");
  const [active, setActive] = useState(entry?.active ?? true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!question.trim() || !answer.trim()) {
      setError("Question and answer are required.");
      return;
    }

    setSaving(true);
    setError(null);
    try {
      if (isEdit) {
        await updateKnowledgeEntry(entry.id, {
          category,
          question: question.trim(),
          answer: answer.trim(),
          active,
        });
      } else {
        await createKnowledgeEntry({
          category,
          question: question.trim(),
          answer: answer.trim(),
          active,
        });
      }
      onSaved();
    } catch {
      setError("Failed to save entry. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/20 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative w-full max-w-lg rounded-2xl bg-white/90 backdrop-blur-xl border border-white/50 shadow-floating p-6 space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-text-primary">
            {isEdit ? "Edit entry" : "Add entry"}
          </h2>
          <button
            onClick={onClose}
            className="h-8 w-8 rounded-lg hover:bg-neutral-100 flex items-center justify-center transition-colors"
          >
            <X className="h-4 w-4 text-text-tertiary" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Category */}
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1.5">
              Category
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as KnowledgeCategory)}
              className="w-full rounded-xl bg-white/60 border border-white/50 px-3 py-2.5 text-sm text-text-primary outline-none focus:ring-2 focus:ring-accent-blue/30 shadow-resting"
            >
              {categoryOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {/* Question */}
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1.5">
              Question
            </label>
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="e.g. What are your office hours?"
              className="w-full rounded-xl bg-white/60 border border-white/50 px-3 py-2.5 text-sm text-text-primary placeholder:text-text-tertiary outline-none focus:ring-2 focus:ring-accent-blue/30 shadow-resting"
            />
          </div>

          {/* Answer */}
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1.5">
              Answer
            </label>
            <textarea
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              rows={4}
              placeholder="The answer the AI will use when patients ask this question..."
              className="w-full rounded-xl bg-white/60 border border-white/50 px-3 py-2.5 text-sm text-text-primary placeholder:text-text-tertiary outline-none focus:ring-2 focus:ring-accent-blue/30 shadow-resting resize-none"
            />
          </div>

          {/* Active toggle */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setActive(!active)}
              className={`relative h-6 w-11 rounded-full transition-colors ${
                active ? "bg-accent-blue" : "bg-neutral-200"
              }`}
            >
              <span
                className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                  active ? "translate-x-5" : "translate-x-0"
                }`}
              />
            </button>
            <span className="text-sm text-text-secondary">
              {active ? "Active — AI will use this entry" : "Inactive — AI will skip this entry"}
            </span>
          </div>

          {/* Error */}
          {error && (
            <p className="text-sm text-state-error">{error}</p>
          )}

          {/* Actions */}
          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded-xl px-4 py-2.5 text-sm font-medium text-text-secondary hover:bg-neutral-100 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-accent-blue px-5 py-2.5 text-sm font-medium text-text-inverse hover:bg-accent-blue/90 transition-colors shadow-resting disabled:opacity-60"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {isEdit ? "Save changes" : "Add entry"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ─── Delete confirmation ─── */
function DeleteModal({
  entry,
  onClose,
  onDeleted,
}: {
  entry: KnowledgeEntry;
  onClose: () => void;
  onDeleted: () => void;
}) {
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleDelete() {
    setDeleting(true);
    setError(null);
    try {
      await deleteKnowledgeEntry(entry.id);
      onDeleted();
    } catch {
      setError("Failed to delete entry. Please try again.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/20 backdrop-blur-sm"
        onClick={onClose}
      />
      <div className="relative w-full max-w-sm rounded-2xl bg-white/90 backdrop-blur-xl border border-white/50 shadow-floating p-6 space-y-4">
        <h2 className="text-lg font-semibold text-text-primary">
          Delete entry?
        </h2>
        <p className="text-sm text-text-secondary">
          This will permanently remove &ldquo;{entry.question}&rdquo; from the
          knowledge base. The AI will no longer use this entry.
        </p>

        {error && <p className="text-sm text-state-error">{error}</p>}

        <div className="flex justify-end gap-3 pt-2">
          <button
            onClick={onClose}
            disabled={deleting}
            className="rounded-xl px-4 py-2.5 text-sm font-medium text-text-secondary hover:bg-neutral-100 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleDelete}
            disabled={deleting}
            className="inline-flex items-center gap-2 rounded-xl bg-state-error px-5 py-2.5 text-sm font-medium text-white hover:bg-state-error/90 transition-colors shadow-resting disabled:opacity-60"
          >
            {deleting && <Loader2 className="h-4 w-4 animate-spin" />}
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}

/* ─── Page ─── */
export default function KnowledgeBasePage() {
  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState("All");
  const [entries, setEntries] = useState<KnowledgeEntry[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Modal state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editEntry, setEditEntry] = useState<KnowledgeEntry | null>(null);
  const [deleteEntry, setDeleteEntry] = useState<KnowledgeEntry | null>(null);

  const PAGE_SIZE = 50;

  const loadEntries = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchKnowledgeEntries({
        page,
        page_size: PAGE_SIZE,
        category: categoryFilterMap[activeFilter],
        search: search || undefined,
      });
      setEntries(result.data);
      setTotal(result.meta.total);
    } catch {
      setError("Unable to load knowledge base. Is the backend running?");
    } finally {
      setLoading(false);
    }
  }, [page, activeFilter, search]);

  useEffect(() => {
    loadEntries();
  }, [loadEntries]);

  useEffect(() => {
    setPage(1);
  }, [activeFilter, search]);

  const totalPages = Math.ceil(total / PAGE_SIZE);

  function handleSaved() {
    setShowCreateModal(false);
    setEditEntry(null);
    loadEntries();
  }

  function handleDeleted() {
    setDeleteEntry(null);
    loadEntries();
  }

  return (
    <>
      <Topbar title="Knowledge base" />
      <main className="flex-1 p-8 space-y-6">
        {/* Header row */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <p className="text-sm text-text-secondary">
              Manage the questions and answers your AI uses to respond to
              patients.
            </p>
          </div>
          <button
            onClick={() => setShowCreateModal(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-accent-blue px-5 py-2.5 text-sm font-medium text-text-inverse hover:bg-accent-blue/90 transition-colors shadow-resting"
          >
            <Plus className="h-4 w-4" />
            Add entry
          </button>
        </div>

        {/* Search + filters */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-tertiary" />
            <input
              type="text"
              placeholder="Search knowledge base..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-full bg-white/40 backdrop-blur-xl border border-white/50 pl-9 pr-4 py-2.5 text-sm text-text-primary placeholder:text-text-tertiary outline-none focus:ring-2 focus:ring-accent-blue/30 transition-shadow shadow-resting"
            />
          </div>
          <div className="flex items-center gap-2">
            {categoryFilters.map((f) => (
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

        {/* Loading skeleton */}
        {loading && (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="rounded-2xl bg-white/40 backdrop-blur-xl border border-white/50 p-5 shadow-resting"
              >
                <div className="flex items-start gap-3">
                  <div className="h-9 w-9 rounded-full bg-neutral-150 animate-pulse shrink-0" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 w-16 bg-neutral-100 rounded-full animate-pulse" />
                    <div className="h-4 w-64 bg-neutral-150 rounded animate-pulse" />
                    <div className="h-3 w-full bg-neutral-100 rounded animate-pulse" />
                    <div className="h-3 w-3/4 bg-neutral-100 rounded animate-pulse" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Error state */}
        {!loading && error && (
          <div className="rounded-2xl bg-white/40 backdrop-blur-xl border border-white/50 shadow-resting px-6 py-16 text-center">
            <p className="text-sm text-state-error">{error}</p>
            <button
              onClick={loadEntries}
              className="mt-3 text-sm text-accent-blue hover:underline"
            >
              Try again
            </button>
          </div>
        )}

        {/* Empty state */}
        {!loading && !error && entries.length === 0 && (
          <div className="rounded-2xl bg-white/40 backdrop-blur-xl border border-white/50 shadow-resting px-6 py-16 text-center">
            <div className="h-12 w-12 rounded-full bg-accent-blue-soft flex items-center justify-center mx-auto mb-3">
              <BookOpen className="h-5 w-5 text-accent-blue" />
            </div>
            <p className="text-sm font-medium text-text-primary">
              No entries yet
            </p>
            <p className="text-xs text-text-tertiary mt-1">
              Add questions and answers to teach your AI how to respond to
              patients.
            </p>
            <button
              onClick={() => setShowCreateModal(true)}
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-accent-blue px-4 py-2 text-sm font-medium text-text-inverse hover:bg-accent-blue/90 transition-colors shadow-raised"
            >
              <Plus className="h-4 w-4" />
              Add first entry
            </button>
          </div>
        )}

        {/* Entries */}
        {!loading && !error && entries.length > 0 && (
          <div className="space-y-3">
            {entries.map((entry) => {
              const cat = categoryConfig[entry.category];
              const CatIcon = cat?.icon || HelpCircle;
              return (
                <div
                  key={entry.id}
                  className="rounded-2xl bg-white/40 backdrop-blur-xl border border-white/50 p-5 shadow-resting hover:shadow-raised transition-shadow"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3 flex-1">
                      <div
                        className={`h-9 w-9 rounded-full ${cat?.bg} flex items-center justify-center shrink-0 mt-0.5`}
                      >
                        <CatIcon className={`h-4 w-4 ${cat?.fg}`} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${cat?.bg} ${cat?.fg}`}
                          >
                            {cat?.label}
                          </span>
                          {!entry.active && (
                            <span className="rounded-full px-2 py-0.5 text-[10px] font-medium bg-neutral-150 text-text-tertiary">
                              Inactive
                            </span>
                          )}
                        </div>
                        <h3 className="text-sm font-semibold text-text-primary">
                          {entry.question}
                        </h3>
                        <p className="mt-1 text-sm text-text-secondary leading-relaxed line-clamp-2">
                          {entry.answer}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        onClick={() => setEditEntry(entry)}
                        className="h-8 w-8 rounded-lg hover:bg-neutral-100 flex items-center justify-center transition-colors"
                        title="Edit entry"
                      >
                        <Pencil className="h-3.5 w-3.5 text-text-tertiary" />
                      </button>
                      <button
                        onClick={() => setDeleteEntry(entry)}
                        className="h-8 w-8 rounded-lg hover:bg-state-error-soft flex items-center justify-center transition-colors group"
                        title="Delete entry"
                      >
                        <Trash2 className="h-3.5 w-3.5 text-text-tertiary group-hover:text-state-error" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Pagination */}
        {!loading && !error && total > PAGE_SIZE && (
          <div className="flex items-center justify-between text-sm text-text-tertiary">
            <span>
              Showing {(page - 1) * PAGE_SIZE + 1}&ndash;
              {Math.min(page * PAGE_SIZE, total)} of {total} entries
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
        )}
      </main>

      {/* Modals */}
      {showCreateModal && (
        <EntryModal onClose={() => setShowCreateModal(false)} onSaved={handleSaved} />
      )}
      {editEntry && (
        <EntryModal
          entry={editEntry}
          onClose={() => setEditEntry(null)}
          onSaved={handleSaved}
        />
      )}
      {deleteEntry && (
        <DeleteModal
          entry={deleteEntry}
          onClose={() => setDeleteEntry(null)}
          onDeleted={handleDeleted}
        />
      )}
    </>
  );
}
