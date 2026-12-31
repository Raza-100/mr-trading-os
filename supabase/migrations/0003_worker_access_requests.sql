-- Idempotent. Run after 0001 and 0002.
create table if not exists public.worker_access_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  phone text not null,
  full_name text,
  status text not null default 'pending',
  previous_role text,
  requested_at timestamptz not null default timezone('utc', now()),
  reviewed_at timestamptz,
  reviewed_by uuid references public.profiles(id) on delete set null
);

alter table public.worker_access_requests add column if not exists previous_role text;
alter table public.worker_access_requests add column if not exists reviewed_at timestamptz;
alter table public.worker_access_requests add column if not exists reviewed_by uuid references public.profiles(id) on delete set null;

alter table public.worker_access_requests drop constraint if exists worker_access_requests_status_check;
alter table public.worker_access_requests add constraint worker_access_requests_status_check
  check (status in ('pending', 'approved', 'rejected'));

create unique index if not exists uq_worker_access_requests_user on public.worker_access_requests(user_id);
create index if not exists idx_worker_access_requests_status on public.worker_access_requests(status, requested_at desc);

alter table public.worker_access_requests enable row level security;
revoke all on public.worker_access_requests from anon, authenticated;
grant select on public.worker_access_requests to authenticated;

-- Drop every existing policy so no older permissive one survives.
do $$
declare pol record;
begin
  for pol in select policyname from pg_policies
    where schemaname = 'public' and tablename = 'worker_access_requests'
  loop
    execute format('drop policy %I on public.worker_access_requests', pol.policyname);
  end loop;
end $$;

-- Read own row, or all rows as an active owner. Writes go through the functions in 0004.
create policy "war_select_self_or_owner"
on public.worker_access_requests for select to authenticated
using (
  user_id = (select auth.uid())
  or exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.role::text = 'owner' and p.is_active = true
  )
);
