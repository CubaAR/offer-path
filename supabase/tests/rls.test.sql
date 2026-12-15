begin;

select plan(7);

-- Seed two auth users in local transaction
insert into auth.users (id, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, aud, role)
values
  ('11111111-1111-4111-8111-111111111111', 'alice@example.com', 'hash', now(), '{}'::jsonb, '{}'::jsonb, 'authenticated', 'authenticated'),
  ('22222222-2222-4222-8222-222222222222', 'bob@example.com', 'hash', now(), '{}'::jsonb, '{}'::jsonb, 'authenticated', 'authenticated')
on conflict (id) do nothing;

-- Create a resume owned by Bob (user 2) and one owned by Alice (user 1)
set local role authenticated;
select set_config('request.jwt.claim.sub', '22222222-2222-4222-8222-222222222222', true);
insert into public.resumes (id, user_id, label, file_name, storage_path, mime_type, size_bytes)
values (
  'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  '22222222-2222-4222-8222-222222222222',
  'Bob Resume',
  'bob.pdf',
  '22222222-2222-4222-8222-222222222222/bob.pdf',
  'application/pdf',
  1024
);

select set_config('request.jwt.claim.sub', '11111111-1111-4111-8111-111111111111', true);
insert into public.resumes (id, user_id, label, file_name, storage_path, mime_type, size_bytes)
values (
  'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  '11111111-1111-4111-8111-111111111111',
  'Alice Resume',
  'alice.pdf',
  '11111111-1111-4111-8111-111111111111/alice.pdf',
  'application/pdf',
  2048
);

-- 1. Trigger logs status_change on insert and status update, and ignores position-only reorders
insert into public.applications (id, user_id, client_ref, job_id, title, company, status, position, resume_id, last_activity_at)
values (
  'app11111-1111-4111-8111-111111111111',
  '11111111-1111-4111-8111-111111111111',
  'c1111111-1111-4111-8111-111111111111',
  'job-1',
  'Frontend Engineer',
  'Acme',
  'applied',
  1024,
  'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  '2026-01-01T00:00:00Z'
);

update public.applications
set position = 512
where id = 'app11111-1111-4111-8111-111111111111';

update public.applications
set status = 'screening'
where id = 'app11111-1111-4111-8111-111111111111';

select is(
  (select count(*)::int from public.application_events where application_id = 'app11111-1111-4111-8111-111111111111' and type = 'status_change'),
  2,
  'log_status() logs status_change on insert and status update only (ignores position reorder)'
);

-- 2. Forged status_change rejection (42501)
select throws_ok(
  $$insert into public.application_events (application_id, user_id, type, payload)
    values ('app11111-1111-4111-8111-111111111111', '11111111-1111-4111-8111-111111111111', 'status_change', '{"to":"offer"}'::jsonb)$$,
  '42501',
  null,
  'add_events RLS policy rejects forged status_change events from authenticated clients'
);

-- 3. Idempotent client_ref conflict handling
insert into public.applications (user_id, client_ref, job_id, title, company, status)
values (
  '11111111-1111-4111-8111-111111111111',
  'c1111111-1111-4111-8111-111111111111',
  'job-1',
  'Frontend Engineer',
  'Acme',
  'applied'
)
on conflict (user_id, client_ref) do nothing;

select is(
  (select count(*)::int from public.applications where user_id = '11111111-1111-4111-8111-111111111111' and client_ref = 'c1111111-1111-4111-8111-111111111111'),
  1,
  'client_ref conflict handling prevents duplicate application creation'
);

-- 4. Cross-user read isolation
select set_config('request.jwt.claim.sub', '22222222-2222-4222-8222-222222222222', true);
select is(
  (select count(*)::int from public.applications where id = 'app11111-1111-4111-8111-111111111111'),
  0,
  'Cross-user read isolation hides Alice applications from Bob'
);

-- 5. Cross-user update isolation
with updated as (
  update public.applications
  set status = 'rejected'
  where id = 'app11111-1111-4111-8111-111111111111'
  returning id
)
select is(
  (select count(*)::int from updated),
  0,
  'Cross-user update isolation blocks Bob from updating Alice applications'
);

-- 6. Cross-user resume FK rejection (23503)
select set_config('request.jwt.claim.sub', '11111111-1111-4111-8111-111111111111', true);
select throws_ok(
  $$insert into public.applications (user_id, job_id, title, company, resume_id)
    values ('11111111-1111-4111-8111-111111111111', 'job-2', 'Backend Engineer', 'Beta', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb')$$,
  '23503',
  null,
  'Composite FK rejects attaching another user resume_id'
);

-- 7. Column-level ON DELETE SET NULL (resume_id) preserves application and last_activity_at
select set_config(
  'test.prev_activity',
  (select last_activity_at::text from public.applications where id = 'app11111-1111-4111-8111-111111111111'),
  true
);

delete from public.resumes where id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

select is(
  (select (resume_id is null and last_activity_at::text = current_setting('test.prev_activity'))::boolean
   from public.applications
   where id = 'app11111-1111-4111-8111-111111111111'),
  true,
  'Deleting resume sets only resume_id to null without deleting application or changing last_activity_at'
);

select * from finish();

rollback;
