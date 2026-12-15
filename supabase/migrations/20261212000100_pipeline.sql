create extension if not exists pgcrypto;

create table if not exists public.user_profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  target_skills text[] not null default '{}',
  updated_at timestamptz not null default now()
);

alter table public.user_profiles enable row level security;

drop policy if exists "Users can read their own profile" on public.user_profiles;
create policy "Users can read their own profile"
  on public.user_profiles
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can upsert their own profile" on public.user_profiles;
create policy "Users can upsert their own profile"
  on public.user_profiles
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update their own profile" on public.user_profiles;
create policy "Users can update their own profile"
  on public.user_profiles
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

revoke all on table public.user_profiles from public, anon, authenticated;
grant select, insert, update on table public.user_profiles to authenticated;

create table if not exists public.resumes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  label text not null check (length(trim(label)) > 0),
  file_name text not null check (length(trim(file_name)) > 0),
  storage_path text not null check (length(trim(storage_path)) > 0),
  mime_type text not null check (
    mime_type in (
      'application/pdf',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    )
  ),
  size_bytes integer not null check (size_bytes > 0 and size_bytes <= 5242880),
  created_at timestamptz not null default now(),
  constraint resumes_id_user_unique unique (id, user_id)
);

create table if not exists public.applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  client_ref uuid not null default gen_random_uuid(),
  job_id text not null,
  title text not null,
  company text not null,
  location text not null default 'Remote',
  apply_url text,
  status text not null default 'applied' check (
    status in ('saved', 'applied', 'screening', 'technical', 'offer', 'rejected')
  ),
  position double precision not null default 1024,
  resume_id uuid,
  resume_version text not null default 'Frontend_v1.pdf',
  notes text not null default '',
  follow_up_date date,
  applied_at date not null default current_date,
  last_activity_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint applications_user_client_ref_unique unique (user_id, client_ref),
  constraint applications_resume_owner_fkey
    foreign key (resume_id, user_id)
    references public.resumes (id, user_id)
    on delete set null (resume_id)
);

create index if not exists applications_user_status_position_idx
  on public.applications (user_id, status, position);

create table if not exists public.application_events (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.applications (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  type text not null check (length(trim(type)) > 0),
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists application_events_app_created_idx
  on public.application_events (application_id, created_at desc);

create or replace function public.applications_before_write()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  if tg_op = 'INSERT' then
    new.last_activity_at := coalesce(new.last_activity_at, now());
  elsif new.status is distinct from old.status or new.notes is distinct from old.notes then
    new.last_activity_at := now();
  else
    new.last_activity_at := old.last_activity_at;
  end if;
  return new;
end;
$$;

drop trigger if exists applications_before_write_trg on public.applications;
create trigger applications_before_write_trg
  before insert or update on public.applications
  for each row
  execute function public.applications_before_write();

create or replace function public.log_status()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.application_events (application_id, user_id, type, payload)
  values (
    new.id,
    new.user_id,
    'status_change',
    jsonb_build_object(
      'from', case when tg_op = 'UPDATE' then old.status else null end,
      'to', new.status
    )
  );
  return new;
end;
$$;

revoke execute on function public.log_status() from public, anon, authenticated;

drop trigger if exists applications_log_status_insert_trg on public.applications;
create trigger applications_log_status_insert_trg
  after insert on public.applications
  for each row
  execute function public.log_status();

drop trigger if exists applications_log_status_update_trg on public.applications;
create trigger applications_log_status_update_trg
  after update on public.applications
  for each row
  when (old.status is distinct from new.status)
  execute function public.log_status();

alter table public.resumes enable row level security;
alter table public.applications enable row level security;
alter table public.application_events enable row level security;

revoke all on table public.resumes, public.applications, public.application_events from public, anon, authenticated;
grant select, insert, update, delete on table public.resumes to authenticated;
grant select, insert, update, delete on table public.applications to authenticated;
grant select, insert on table public.application_events to authenticated;

drop policy if exists "resumes_select_own" on public.resumes;
create policy "resumes_select_own"
  on public.resumes
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "resumes_insert_own" on public.resumes;
create policy "resumes_insert_own"
  on public.resumes
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "resumes_update_own" on public.resumes;
create policy "resumes_update_own"
  on public.resumes
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "resumes_delete_own" on public.resumes;
create policy "resumes_delete_own"
  on public.resumes
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "applications_select_own" on public.applications;
create policy "applications_select_own"
  on public.applications
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "applications_insert_own" on public.applications;
create policy "applications_insert_own"
  on public.applications
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "applications_update_own" on public.applications;
create policy "applications_update_own"
  on public.applications
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "applications_delete_own" on public.applications;
create policy "applications_delete_own"
  on public.applications
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "read_events" on public.application_events;
create policy "read_events"
  on public.application_events
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "add_events" on public.application_events;
create policy "add_events"
  on public.application_events
  for insert
  to authenticated
  with check (
    (select auth.uid()) = user_id
    and type <> 'status_change'
    and exists (
      select 1
      from public.applications a
      where a.id = application_id
        and a.user_id = (select auth.uid())
    )
  );

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'resumes',
  'resumes',
  false,
  5242880,
  array[
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ]
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "resumes_storage_select_own" on storage.objects;
create policy "resumes_storage_select_own"
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'resumes'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "resumes_storage_insert_own" on storage.objects;
create policy "resumes_storage_insert_own"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'resumes'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "resumes_storage_delete_own" on storage.objects;
create policy "resumes_storage_delete_own"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'resumes'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
