-- Run in the SQL Editor after 0004. Put your owner email between the quotes first.
-- This repository is public: do not commit the filled-in value.
insert into public.profiles (id, role, full_name, is_active)
select u.id, 'owner'::public.app_role, coalesce(nullif(u.raw_user_meta_data->>'full_name', ''), 'Owner'), true
from auth.users u
where lower(u.email) = lower('') and u.email_confirmed_at is not null
on conflict (id) do update set role = 'owner'::public.app_role, is_active = true;

-- Review: every owner should be someone you recognise.
select p.id, u.email, u.phone, p.is_active from public.profiles p
join auth.users u on u.id = p.id where p.role::text = 'owner';

-- Review: active workers created before the fix were never checked by the database.
select p.id, u.email, u.phone, p.full_name from public.profiles p
join auth.users u on u.id = p.id where p.role::text = 'worker' and p.is_active = true;
