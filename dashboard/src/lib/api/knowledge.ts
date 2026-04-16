import { apiFetch } from "./client";

export type KnowledgeCategory = "faq" | "policy" | "service" | "prep_instructions";

export type KnowledgeEntry = {
  id: string;
  category: KnowledgeCategory;
  question: string;
  answer: string;
  active: boolean;
  created_at: string;
  updated_at: string;
};

export type PaginationMeta = {
  total: number;
  page: number;
  page_size: number;
};

export type KnowledgeEntryCreate = {
  category: KnowledgeCategory;
  question: string;
  answer: string;
  active?: boolean;
};

export type KnowledgeEntryUpdate = {
  category?: KnowledgeCategory;
  question?: string;
  answer?: string;
  active?: boolean;
};

export async function fetchKnowledgeEntries(params?: {
  page?: number;
  page_size?: number;
  category?: string;
  search?: string;
}): Promise<{ data: KnowledgeEntry[]; meta: PaginationMeta }> {
  const query = new URLSearchParams();
  if (params?.page) query.set("page", String(params.page));
  if (params?.page_size) query.set("page_size", String(params.page_size));
  if (params?.category) query.set("category", params.category);
  if (params?.search) query.set("search", params.search);
  const qs = query.toString();
  return apiFetch(`/api/v1/knowledge-base/${qs ? `?${qs}` : ""}`);
}

export async function createKnowledgeEntry(
  data: KnowledgeEntryCreate
): Promise<{ data: KnowledgeEntry }> {
  return apiFetch("/api/v1/knowledge-base/", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function updateKnowledgeEntry(
  id: string,
  data: KnowledgeEntryUpdate
): Promise<{ data: KnowledgeEntry }> {
  return apiFetch(`/api/v1/knowledge-base/${id}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export async function deleteKnowledgeEntry(id: string): Promise<void> {
  await fetch(
    `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"}/api/v1/knowledge-base/${id}`,
    { method: "DELETE" }
  );
}
