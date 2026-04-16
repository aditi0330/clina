-- Add emergency flag and severity to calls table.
-- Emergency calls are flagged in real-time by the voice pipeline
-- using deterministic keyword matching (not LLM-dependent).

alter table public.calls
  add column is_emergency boolean not null default false,
  add column emergency_severity text check (emergency_severity in ('critical', 'urgent'));

create index idx_calls_emergency on public.calls(is_emergency) where is_emergency = true;
