-- Idempotent. Run after 0005.
begin;

create schema if not exists private;
revoke all on schema private from public;

create table if not exists private.otp_settings (
  id boolean primary key default true check (id),
  secret_hash text not null
);
create table if not exists private.otp_grants (
  id bigint generated always as identity primary key,
  phone text not null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  consumed_at timestamptz
);
create index if not exists idx_otp_grants_phone on private.otp_grants(phone, created_at desc);

-- SQL Editor only. Same value as the web app's OTP_GRANT_SECRET.
create or replace function private.set_otp_grant_secret(p_secret text)
returns void language plpgsql set search_path = private as $$
begin
  if length(coalesce(p_secret, '')) < 32 then raise exception 'Use at least 32 random characters'; end if;
  insert into private.otp_settings (id, secret_hash)
  values (true, encode(sha256(convert_to(p_secret, 'UTF8')), 'hex'))
  on conflict (id) do update set secret_hash = excluded.secret_hash;
end;
$$;
revoke all on function private.set_otp_grant_secret(text) from public;

-- Called by the web server after it verifies the CAPTCHA.
create or replace function public.create_otp_grant(p_phone text, p_secret text)
returns void language plpgsql security definer set search_path = public, private as $$
begin
  if not exists (
    select 1 from private.otp_settings
    where secret_hash = encode(sha256(convert_to(coalesce(p_secret, ''), 'UTF8')), 'hex')
  ) then
    raise exception 'OTP is not configured';
  end if;
  if p_phone is null or p_phone !~ '^\+91[6-9][0-9]{9}$' then raise exception 'Invalid phone number'; end if;

  perform pg_advisory_xact_lock(hashtext(p_phone));
  delete from private.otp_grants where created_at < now() - interval '1 day';
  if exists (select 1 from private.otp_grants where phone = p_phone and created_at > now() - interval '45 seconds')
     or (select count(*) from private.otp_grants where phone = p_phone and created_at > now() - interval '1 hour') >= 5 then
    raise exception 'Too many requests. Please wait and try again.';
  end if;
  insert into private.otp_grants (phone, expires_at) values (p_phone, now() + interval '2 minutes');
end;
$$;

-- Called by the Send SMS hook (service role). One grant allows one SMS.
create or replace function public.consume_otp_grant(p_phone text)
returns boolean language plpgsql security definer set search_path = public, private as $$
begin
  update private.otp_grants set consumed_at = now()
  where id = (
    select id from private.otp_grants
    where phone = p_phone and consumed_at is null and expires_at > now()
    order by created_at desc limit 1 for update skip locked
  );
  return found;
end;
$$;

revoke all on function public.create_otp_grant(text, text), public.consume_otp_grant(text)
from public, anon, authenticated;
grant execute on function public.create_otp_grant(text, text) to anon, authenticated;
grant execute on function public.consume_otp_grant(text) to service_role;

-- Paged search for /workers and /customers. Security invoker: RLS still applies.
create or replace function public.search_people(
  p_list text, p_query text default '', p_status text default 'all',
  p_limit int default 25, p_offset int default 0
) returns jsonb language plpgsql stable security invoker set search_path = public as $$
declare
  v_query text := trim(coalesce(p_query, ''));
  v_like text;
  v_digits text;
  v_result jsonb;
begin
  if p_list = 'customers' then
    if not public.is_staff() then raise exception 'Staff access required'; end if;
  elsif not exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role::text = 'owner' and p.is_active = true
  ) then
    raise exception 'Owner access required';
  end if;

  v_like := '%' || replace(replace(replace(v_query, '\', '\\'), '%', '\%'), '_', '\_') || '%';
  if v_query ~ '^[0-9 +()-]+$' then
    v_digits := nullif(regexp_replace(v_query, '[^0-9]', '', 'g'), '');
  end if;

  with base as (
    select p.id, p.full_name as name, p.phone, p.assigned_task as extra,
      case when p_list = 'former' then p.offboarded_at end as ts, to_jsonb(p) as data
    from public.profiles p
    where p_list in ('team', 'former') and p.role::text in ('owner', 'worker')
      and (p.offboarded_at is not null) = (p_list = 'former')
      and (p_list = 'former' or p_status = 'all' or p.is_active = (p_status = 'active'))
      and not exists (select 1 from public.worker_access_requests w where w.user_id = p.id and w.status = 'pending')
    union all
    select w.id, coalesce(w.full_name, ''), w.phone, null, w.requested_at, to_jsonb(w)
    from public.worker_access_requests w where p_list = 'pending' and w.status = 'pending'
    union all
    select c.id, c.full_name, c.phone, concat_ws(' ', c.email, c.delivery_address),
      case when p_list = 'archived' then c.archived_at else c.created_at end, to_jsonb(c)
    from public.customers c
    where p_list in ('customers', 'archived') and (c.archived_at is not null) = (p_list = 'archived')
  ),
  matched as (
    select * from base
    where v_query = '' or name ilike v_like or phone ilike v_like or extra ilike v_like
      or (v_digits is not null and regexp_replace(coalesce(phone, ''), '[^0-9]', '', 'g') like '%' || v_digits || '%')
  ),
  page as (
    select * from matched order by ts desc nulls last, lower(name), id
    limit least(greatest(p_limit, 1), 100) offset greatest(p_offset, 0)
  )
  select jsonb_build_object(
    'total', (select count(*) from matched),
    'rows', coalesce((select jsonb_agg(data order by ts desc nulls last, lower(name), id) from page), '[]'::jsonb)
  ) into v_result;
  return v_result;
end;
$$;
revoke all on function public.search_people(text, text, text, int, int) from public, anon;
grant execute on function public.search_people(text, text, text, int, int) to authenticated;

commit;
