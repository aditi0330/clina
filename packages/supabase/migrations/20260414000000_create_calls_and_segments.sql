-- Call records and transcript segments for the AI receptionist voice pipeline.
-- Each test call or phone call creates one row in `calls` with N rows in `transcript_segments`.

create table public.calls (
  id             uuid primary key default gen_random_uuid(),
  caller_phone   text,
  caller_name    text,
  direction      text not null default 'inbound' check (direction in ('inbound', 'outbound')),
  intent         text,
  outcome        text default 'resolved' check (outcome in ('resolved', 'escalated', 'voicemail', 'abandoned')),
  duration_sec   integer,
  started_at     timestamptz not null default now(),
  ended_at       timestamptz,
  correlation_id text not null,
  created_at     timestamptz not null default now()
);

create table public.transcript_segments (
  id         uuid primary key default gen_random_uuid(),
  call_id    uuid not null references public.calls(id) on delete cascade,
  role       text not null check (role in ('user', 'assistant', 'system')),
  content    text not null,
  latency_ms integer,
  seq        integer not null,
  created_at timestamptz not null default now()
);

create index idx_segments_call_id on public.transcript_segments(call_id);
create index idx_calls_started_at on public.calls(started_at desc);

-- RLS enabled with permissive policy for development.
-- Tenant-scoped policies will replace these when auth is added.
alter table public.calls enable row level security;
alter table public.transcript_segments enable row level security;
create policy "dev_all_calls" on public.calls for all using (true);
create policy "dev_all_segments" on public.transcript_segments for all using (true);
