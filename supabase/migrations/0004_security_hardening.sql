-- Idempotent. Run after 0003. Re-run this file if 0002 is ever run again.
begin;

-- 1. Signup never grants owner; workers start inactive.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  wants_worker boolean := coalesce(new.raw_user_meta_data->>'role', '') = 'worker';
begin
  insert into public.profiles (id, role, full_name, phone, is_active)
  values (
    new.id,
    case when wants_worker then 'worker'::public.app_role else 'customer'::public.app_role end,
    coalesce(
      nullif(trim(new.raw_user_meta_data->>'full_name'), ''),
      nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
      'User'
    ),
    nullif(new.phone, ''),
    not wants_worker
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

-- No API session can create an owner. SQL Editor and service role (auth.uid() is null) can.
create or replace function public.guard_owner_role()
returns trigger language plpgsql set search_path = public as $$
begin
  if auth.uid() is not null and new.role::text = 'owner'
     and (tg_op = 'INSERT' or old.role is distinct from new.role) then
    raise exception 'Owner role can only be granted from the SQL Editor';
  end if;
  return new;
end;
$$;
drop trigger if exists trg_guard_owner_role on public.profiles;
create trigger trg_guard_owner_role before insert or update on public.profiles
for each row execute function public.guard_owner_role();

-- 2. Phone format for customers: +91XXXXXXXXXX
create or replace function public.normalize_phone(p text)
returns text language sql immutable set search_path = public as $$
  select case
    when d ~ '^[6-9][0-9]{9}$' then '+91' || d
    when d ~ '^0[6-9][0-9]{9}$' then '+91' || substr(d, 2)
    when d ~ '^91[6-9][0-9]{9}$' then '+' || d
    when d = '' then null
    else '+' || d
  end
  from (select regexp_replace(coalesce(p, ''), '[^0-9]', '', 'g') as d) s;
$$;

create or replace function public.normalize_customer_phone()
returns trigger language plpgsql set search_path = public as $$
begin
  new.phone := coalesce(public.normalize_phone(new.phone), new.phone);
  return new;
end;
$$;
drop trigger if exists trg_customers_phone on public.customers;
create trigger trg_customers_phone before insert or update of phone on public.customers
for each row execute function public.normalize_customer_phone();

alter table public.sales add column if not exists customer_name text;

-- 3. Rebuild policies on tables that had gaps.
do $$
declare pol record;
begin
  for pol in select tablename, policyname from pg_policies
    where schemaname = 'public' and tablename in ('profiles', 'customers')
  loop
    execute format('drop policy %I on public.%I', pol.policyname, pol.tablename);
  end loop;
end $$;

-- Old self-update policy queried profiles inside itself and let users reactivate themselves.
create policy "profiles_select_self_or_owner" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or public.is_owner());
create policy "profiles_update_owner" on public.profiles for update to authenticated
  using (public.is_owner()) with check (public.is_owner());

-- Customers never write their own row directly: that allowed claiming another person's phone.
create policy "customers_select_staff_or_self" on public.customers for select to authenticated
  using (public.is_staff() or user_id = (select auth.uid()));
create policy "customers_insert_staff" on public.customers for insert to authenticated
  with check (public.is_owner() or (public.is_staff() and user_id is null));
create policy "customers_update_owner" on public.customers for update to authenticated
  using (public.is_owner()) with check (public.is_owner());
create policy "customers_delete_owner" on public.customers for delete to authenticated
  using (public.is_owner());

-- Online ordering has no UI yet; client-priced inserts were possible.
drop policy if exists "orders_insert_owner_or_customer" on public.orders;
drop policy if exists "orders_insert_owner" on public.orders;
create policy "orders_insert_owner" on public.orders for insert to authenticated
  with check (public.is_owner());
drop policy if exists "order_items_insert_owner_or_customer" on public.order_items;
drop policy if exists "order_items_insert_owner" on public.order_items;
create policy "order_items_insert_owner" on public.order_items for insert to authenticated
  with check (public.is_owner());

-- cost_price / unit_cost were readable by the public. Customers now use functions below.
drop policy if exists "products_select_staff_or_published" on public.products;
drop policy if exists "products_select_staff" on public.products;
create policy "products_select_staff" on public.products for select to authenticated
  using (public.is_staff());
drop policy if exists "sale_items_select_owner_or_customer" on public.sale_items;
drop policy if exists "sale_items_select_staff" on public.sale_items;
create policy "sale_items_select_staff" on public.sale_items for select to authenticated
  using (public.is_staff());
drop policy if exists "sales_select_staff" on public.sales;
create policy "sales_select_staff" on public.sales for select to authenticated
  using (public.is_staff());
drop policy if exists "stock_movements_insert_staff" on public.stock_movements;
drop policy if exists "stock_movements_insert_owner" on public.stock_movements;
create policy "stock_movements_insert_owner" on public.stock_movements for insert to authenticated
  with check (public.is_owner());

-- 4. Customer-safe reads.
create or replace function public.get_public_catalog()
returns table (id uuid, name text, sku text, category text, unit text, selling_price numeric, stock_quantity numeric)
language sql stable security definer set search_path = public as $$
  select p.id, p.name, p.sku, p.category, p.unit, p.selling_price, p.stock_quantity
  from public.products p
  where p.is_active and p.is_published_online
  order by p.name limit 40;
$$;

create or replace function public.get_my_bill_items(p_sale_ids uuid[])
returns table (id uuid, sale_id uuid, product_id uuid, quantity numeric, unit_price numeric, line_total numeric, product_name text, sku text, unit text)
language sql stable security definer set search_path = public as $$
  select i.id, i.sale_id, i.product_id, i.quantity, i.unit_price, i.line_total, p.name, p.sku, p.unit
  from public.sale_items i
  join public.sales s on s.id = i.sale_id
  join public.customers c on c.id = s.customer_id and c.user_id = auth.uid()
  join public.products p on p.id = i.product_id
  where i.sale_id = any(p_sale_ids);
$$;

-- 5. Link the signed-in, OTP-verified phone to its customer record.
create or replace function public.link_my_customer(p_full_name text default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  v_phone text;
  v_name text;
  v_id uuid;
  v_role text;
begin
  if uid is null then raise exception 'Not signed in'; end if;

  select public.normalize_phone(u.phone) into v_phone
  from auth.users u where u.id = uid and u.phone_confirmed_at is not null;

  -- A new number that picked "Worker" by mistake and never requested access becomes a customer.
  if v_phone is not null then
    update public.profiles set role = 'customer', is_active = true
    where id = uid and role::text = 'worker' and is_active = false
      and not exists (select 1 from public.worker_access_requests w where w.user_id = uid);
  end if;

  select role::text into v_role from public.profiles where id = uid and is_active = true;
  if v_role is distinct from 'customer' then return null; end if;

  if nullif(trim(p_full_name), '') is not null then
    update public.profiles set full_name = left(trim(p_full_name), 120) where id = uid;
  end if;
  update public.profiles set phone = coalesce(v_phone, phone) where id = uid;

  select id into v_id from public.customers where user_id = uid;
  if v_id is not null or v_phone is null then return v_id; end if;

  select id into v_id from public.customers
  where user_id is null and public.normalize_phone(phone) = v_phone
  order by created_at limit 1 for update;

  if v_id is not null then
    update public.customers set user_id = uid where id = v_id;
    return v_id;
  end if;

  select full_name into v_name from public.profiles where id = uid;
  insert into public.customers (user_id, full_name, phone)
  values (uid, coalesce(nullif(v_name, ''), 'Customer'), v_phone)
  on conflict do nothing
  returning id into v_id;
  return v_id;
end;
$$;

-- 6. Worker access request and owner review.
create or replace function public.request_worker_access(p_full_name text default null)
returns text language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  v_phone text;
  v_profile public.profiles%rowtype;
  v_name text;
  v_status text;
begin
  select public.normalize_phone(u.phone) into v_phone
  from auth.users u where u.id = uid and u.phone_confirmed_at is not null;
  if v_phone is null then raise exception 'Verify your phone number first'; end if;

  select * into v_profile from public.profiles where id = uid;
  if not found then raise exception 'Profile missing. Contact the owner.'; end if;
  if v_profile.role::text = 'owner' then return 'approved'; end if;
  if v_profile.role::text = 'worker' and v_profile.is_active then return 'approved'; end if;

  v_name := coalesce(nullif(left(trim(p_full_name), 120), ''), v_profile.full_name);

  insert into public.worker_access_requests (user_id, phone, full_name, status, previous_role)
  values (uid, v_phone, v_name, 'pending',
    case when exists (select 1 from public.customers c where c.user_id = uid) then 'customer' end)
  on conflict (user_id) do update
    set phone = excluded.phone, full_name = excluded.full_name
  returning status into v_status;

  update public.profiles set role = 'worker', is_active = false, full_name = v_name, phone = v_phone
  where id = uid and v_status = 'pending';

  return v_status;
end;
$$;

create or replace function public.review_worker_request(p_request_id uuid, p_approve boolean)
returns void language plpgsql security definer set search_path = public as $$
declare req public.worker_access_requests%rowtype;
begin
  if not public.is_owner() then raise exception 'Only the owner can approve workers'; end if;

  select * into req from public.worker_access_requests where id = p_request_id for update;
  if not found or req.status <> 'pending' then raise exception 'Request is no longer pending'; end if;

  update public.worker_access_requests
  set status = case when p_approve then 'approved' else 'rejected' end,
      reviewed_at = timezone('utc', now()), reviewed_by = auth.uid()
  where id = p_request_id;

  update public.profiles set
    role = case when not p_approve and req.previous_role = 'customer'
      then 'customer'::public.app_role else 'worker'::public.app_role end,
    is_active = p_approve or coalesce(req.previous_role = 'customer', false)
  where id = req.user_id and role::text <> 'owner';
end;
$$;

-- 7. Atomic POS sale and stock movement for owner and workers.
create sequence if not exists public.invoice_number_seq;

create or replace function public.record_pos_sale(
  p_items jsonb, p_customer_id uuid, p_customer_name text,
  p_payment_method text, p_discount numeric, p_tax numeric
) returns jsonb language plpgsql security definer set search_path = public as $$
declare
  line record;
  prod public.products%rowtype;
  v_sale uuid;
  v_invoice text;
  v_name text := nullif(left(trim(p_customer_name), 120), '');
  v_subtotal numeric(12,2) := 0;
  v_discount numeric(12,2);
  v_total numeric(12,2);
begin
  if not public.is_staff() then raise exception 'Staff access required'; end if;
  if p_items is null or jsonb_array_length(p_items) = 0 then raise exception 'The bill is empty'; end if;
  if coalesce(p_discount, 0) < 0 or coalesce(p_tax, 0) < 0 then
    raise exception 'Discount and tax cannot be negative';
  end if;

  if p_customer_id is not null then
    select coalesce(v_name, full_name) into v_name from public.customers where id = p_customer_id;
    if not found then raise exception 'Customer not found'; end if;
  end if;

  v_invoice := 'INV-' || to_char(now() at time zone 'Asia/Kolkata', 'YYYYMMDD') || '-'
    || lpad(nextval('public.invoice_number_seq')::text, 5, '0');

  insert into public.sales (invoice_number, customer_id, customer_name, payment_method, sold_by)
  values (v_invoice, p_customer_id, v_name, p_payment_method::public.payment_method, auth.uid())
  returning id into v_sale;

  -- Grouped and ordered by product so concurrent bills cannot oversell or deadlock.
  for line in
    select (e->>'productId')::uuid as product_id, sum((e->>'quantity')::numeric) as qty,
           bool_and((e->>'quantity')::numeric > 0) as positive
    from jsonb_array_elements(p_items) e group by 1 order by 1
  loop
    if line.positive is not true then raise exception 'Quantity must be above zero'; end if;
    select * into prod from public.products where id = line.product_id and is_active for update;
    if not found then raise exception 'A product on this bill is no longer available'; end if;
    if line.qty > prod.stock_quantity then
      raise exception 'Not enough stock for %. Available: %', prod.name, prod.stock_quantity;
    end if;

    insert into public.sale_items (sale_id, product_id, quantity, unit_cost, unit_price, line_total)
    values (v_sale, prod.id, line.qty, prod.cost_price, prod.selling_price, round(prod.selling_price * line.qty, 2));
    update public.products set stock_quantity = stock_quantity - line.qty where id = prod.id;
    insert into public.stock_movements (product_id, movement_type, quantity_delta, unit_cost, note, performed_by)
    values (prod.id, 'sale', -line.qty, prod.cost_price, 'POS Bill ' || v_invoice, auth.uid());
    v_subtotal := v_subtotal + round(prod.selling_price * line.qty, 2);
  end loop;

  v_discount := least(coalesce(p_discount, 0), v_subtotal);
  v_total := v_subtotal - v_discount + coalesce(p_tax, 0);
  update public.sales set subtotal = v_subtotal, discount_amount = v_discount,
    tax_amount = coalesce(p_tax, 0), total_amount = v_total where id = v_sale;

  return jsonb_build_object('invoice_number', v_invoice, 'total_amount', v_total);
end;
$$;

create or replace function public.record_stock_movement(
  p_product_id uuid, p_type text, p_quantity numeric, p_unit_cost numeric, p_note text
) returns numeric language plpgsql security definer set search_path = public as $$
declare prod public.products%rowtype;
begin
  if not public.is_staff() then raise exception 'Staff access required'; end if;
  if p_type not in ('stock_entry', 'adjustment') then raise exception 'Invalid movement type'; end if;
  if p_quantity is null or p_quantity = 0 or (p_type = 'stock_entry' and p_quantity < 0) then
    raise exception 'Invalid quantity';
  end if;

  select * into prod from public.products where id = p_product_id for update;
  if not found then raise exception 'Product not found'; end if;
  if prod.stock_quantity + p_quantity < 0 then raise exception 'Stock cannot go below zero'; end if;

  update public.products set
    stock_quantity = stock_quantity + p_quantity,
    cost_price = case when public.is_owner() then coalesce(p_unit_cost, cost_price) else cost_price end
  where id = p_product_id;

  insert into public.stock_movements (product_id, movement_type, quantity_delta, unit_cost, note, performed_by)
  values (p_product_id, p_type::public.stock_movement_type, p_quantity,
    case when public.is_owner() then coalesce(p_unit_cost, prod.cost_price) else prod.cost_price end,
    nullif(trim(p_note), ''), auth.uid());

  return prod.stock_quantity + p_quantity;
end;
$$;

-- Function privileges: signed-in users only; catalog stays public.
revoke all on function
  public.get_my_bill_items(uuid[]), public.link_my_customer(text), public.request_worker_access(text),
  public.review_worker_request(uuid, boolean),
  public.record_pos_sale(jsonb, uuid, text, text, numeric, numeric),
  public.record_stock_movement(uuid, text, numeric, numeric, text), public.get_public_catalog()
from public, anon;
grant execute on function
  public.get_my_bill_items(uuid[]), public.link_my_customer(text), public.request_worker_access(text),
  public.review_worker_request(uuid, boolean),
  public.record_pos_sale(jsonb, uuid, text, text, numeric, numeric),
  public.record_stock_movement(uuid, text, numeric, numeric, text)
to authenticated;
grant execute on function public.get_public_catalog() to anon, authenticated;

commit;
