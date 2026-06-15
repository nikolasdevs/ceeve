-- ─────────────────────────────────────────────────────────────────────────────
-- Ceeve — Supabase schema
-- Run once in the Supabase SQL editor (Dashboard → SQL Editor → New query)
-- ─────────────────────────────────────────────────────────────────────────────

-- Jobs — one row per hiring role
create table if not exists jobs (
  id         uuid primary key default gen_random_uuid(),
  title      text not null,
  config     jsonb not null,         -- JobConfig: { mustHave, niceToHave }
  created_at timestamptz not null default now()
);

-- Runs — one row per screening batch submitted for a job
create table if not exists runs (
  id         uuid primary key default gen_random_uuid(),
  job_id     uuid not null references jobs(id) on delete cascade,
  status     text not null default 'PENDING'
             check (status in ('PENDING', 'SCORING', 'COMPLETE', 'ERROR')),
  created_at timestamptz not null default now()
);

-- Candidates — one row per CV per run
create table if not exists candidates (
  id               uuid primary key,          -- generated in app, not DB
  run_id           uuid not null references runs(id) on delete cascade,
  filename         text not null,
  status           text not null default 'PENDING'
                   check (status in ('PENDING', 'SCORED', 'EXCLUDED', 'PARSE_ERROR')),
  exclusion_reason text,
  overall_score    numeric(5, 2),
  scores           jsonb,                     -- Record<criterion, { score, reason }>
  created_at       timestamptz not null default now()
);

-- ─── Indexes ──────────────────────────────────────────────────────────────────

create index if not exists idx_runs_job_id
  on runs(job_id);

create index if not exists idx_candidates_run_id
  on candidates(run_id);

create index if not exists idx_candidates_status
  on candidates(status);

-- Used by the results page ORDER BY overall_score DESC NULLS LAST
create index if not exists idx_candidates_score
  on candidates(overall_score desc nulls last);

-- ─── Row Level Security ───────────────────────────────────────────────────────
-- Ceeve is a single-user tool with no authentication in this MVP.
-- All DB access goes through the service-role key (supabaseAdmin) which
-- bypasses RLS entirely. RLS is disabled to avoid blocking any future
-- direct Supabase client calls.
--
-- When you add authentication, re-enable RLS and add per-user policies:
--   alter table jobs enable row level security;
--   create policy "owner access" on jobs for all using (auth.uid() = owner_id);

alter table jobs       disable row level security;
alter table runs       disable row level security;
alter table candidates disable row level security;
