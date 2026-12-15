create table if not exists public.saved_jobs (
  user_id uuid not null references auth.users (id) on delete cascade,
  job_id text not null,
  job_snapshot jsonb not null,
  created_at timestamptz not null default now(),
  constraint saved_jobs_user_job_unique unique (user_id, job_id),
  constraint saved_jobs_job_id_nonempty check (length(job_id) > 0),
  constraint saved_jobs_snapshot_matches_id check (
    jsonb_typeof(job_snapshot) = 'object'
    and job_snapshot ? 'id'
    and job_snapshot ->> 'id' = job_id
  )
);

alter table public.saved_jobs enable row level security;

drop policy if exists "Users can read their own saved jobs" on public.saved_jobs;
create policy "Users can read their own saved jobs"
  on public.saved_jobs
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can save jobs for themselves" on public.saved_jobs;
create policy "Users can save jobs for themselves"
  on public.saved_jobs
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can remove their own saved jobs" on public.saved_jobs;
create policy "Users can remove their own saved jobs"
  on public.saved_jobs
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);
revoke all on table public.saved_jobs from anon, authenticated, public;
grant select, insert, delete on table public.saved_jobs to authenticated;
grant select, insert, delete on table public.saved_jobs to authenticated;
