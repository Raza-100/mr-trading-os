-- Idempotent. Run after 0004.
begin;

alter table public.profiles add column if not exists offboarded_at timestamptz;
alter table public.customers add column if not exists archived_at timestamptz;

-- Workers are never hard-deleted: bills and stock entries keep their name.
create or replace function public.set_worker_offboarded(p_user_id uuid, p_offboard boolean)
returns void language plpgsql security definer set search_path = public as $$
declare target public.profiles%rowtype;
begin
  if not exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role::text = 'owner' and p.is_active = true
  ) then
    raise exception 'Only the owner can remove or restore workers';
  end if;

  select * into target from public.profiles where id = p_user_id for update;
  if not found or target.role::text <> 'worker' then
    raise exception 'This person is not a worker';
  end if;
  if p_offboard = (target.offboarded_at is not null) then
    raise exception 'Already done. Refresh the page.';
  end if;

  update public.profiles set
    is_active = not p_offboard,
    offboarded_at = case when p_offboard then timezone('utc', now()) end,
    assigned_task = case when p_offboard then null else assigned_task end
  where id = p_user_id;

  update public.worker_access_requests set
    status = case when p_offboard then 'rejected' else 'approved' end,
    reviewed_at = timezone('utc', now()), reviewed_by = auth.uid()
  where user_id = p_user_id;
end;
$$;

-- Archive when bills or orders exist, otherwise delete. Returns what happened.
create or replace function public.remove_customer(p_customer_id uuid)
returns text language plpgsql security definer set search_path = public as $$
begin
  if not exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role::text = 'owner' and p.is_active = true
  ) then
    raise exception 'Only the owner can remove customers';
  end if;

  -- The row lock makes a concurrent bill wait, so history cannot appear mid-delete.
  perform 1 from public.customers where id = p_customer_id and archived_at is null for update;
  if not found then raise exception 'Customer already removed. Refresh the page.'; end if;

  if exists (select 1 from public.sales where customer_id = p_customer_id)
     or exists (select 1 from public.orders where customer_id = p_customer_id) then
    update public.customers set archived_at = timezone('utc', now()) where id = p_customer_id;
    return 'archived';
  end if;

  delete from public.customers where id = p_customer_id;
  return 'deleted';
end;
$$;

create or replace function public.restore_customer(p_customer_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role::text = 'owner' and p.is_active = true
  ) then
    raise exception 'Only the owner can restore customers';
  end if;
  update public.customers set archived_at = null where id = p_customer_id;
  if not found then raise exception 'Customer not found'; end if;
end;
$$;

-- An archived walk-in who later signs in with the same phone becomes visible again.
create or replace function public.unarchive_on_link()
returns trigger language plpgsql set search_path = public as $$
begin
  if old.user_id is null and new.user_id is not null then
    new.archived_at := null;
  end if;
  return new;
end;
$$;
drop trigger if exists trg_customers_unarchive on public.customers;
create trigger trg_customers_unarchive before update on public.customers
for each row execute function public.unarchive_on_link();

revoke all on function
  public.set_worker_offboarded(uuid, boolean), public.remove_customer(uuid), public.restore_customer(uuid)
from public, anon;
grant execute on function
  public.set_worker_offboarded(uuid, boolean), public.remove_customer(uuid), public.restore_customer(uuid)
to authenticated;

commit;
