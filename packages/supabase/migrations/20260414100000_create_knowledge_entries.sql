-- Knowledge base entries for the AI receptionist.
-- Each entry is a question/answer pair that the AI uses to respond accurately.
-- Categories: faq, policy, service, prep_instructions.

create table public.knowledge_entries (
  id          uuid primary key default gen_random_uuid(),
  category    text not null check (category in ('faq', 'policy', 'service', 'prep_instructions')),
  question    text not null,
  answer      text not null,
  active      boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index idx_knowledge_entries_category on public.knowledge_entries(category);
create index idx_knowledge_entries_active on public.knowledge_entries(active);

-- RLS enabled with permissive policy for development.
-- Tenant-scoped policies will replace these when auth/multi-clinic is added.
alter table public.knowledge_entries enable row level security;
create policy "dev_all_knowledge" on public.knowledge_entries for all using (true);
