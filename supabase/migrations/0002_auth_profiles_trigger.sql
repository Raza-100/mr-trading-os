create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  requested_role text;
  final_role public.app_role;
  meta_full_name text;
  meta_phone text;
begin
  requested_role := lower(coalesce(new.raw_user_meta_data->>'role', 'customer'));
  if requested_role = 'owner' then
    final_role := 'owner'::public.app_role;
  elsif requested_role = 'worker' then
    final_role := 'worker'::public.app_role;
  else
    final_role := 'customer'::public.app_role;
  end if;

  meta_full_name := coalesce(
    nullif(trim(new.raw_user_meta_data->>'full_name'), ''),
    split_part(coalesce(new.email, ''), '@', 1),
    'User'
  );

  meta_phone := nullif(trim(new.raw_user_meta_data->>'phone'), '');

  insert into public.profiles (id, role, full_name, phone, is_active)
  values (new.id, final_role, meta_full_name, meta_phone, true)
  on conflict (id) do update
  set
    full_name = coalesce(nullif(excluded.full_name, ''), public.profiles.full_name),
    phone = coalesce(excluded.phone, public.profiles.phone);

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();
