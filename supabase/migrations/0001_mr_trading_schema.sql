create extension if not exists "pgcrypto";

do $$ begin
  create type public.app_role as enum ('owner', 'worker', 'customer');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.stock_movement_type as enum ('stock_entry', 'purchase', 'sale', 'order', 'adjustment', 'return');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.fulfillment_type as enum ('pickup', 'home_delivery');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.order_status as enum ('pending', 'confirmed', 'packed', 'out_for_delivery', 'completed', 'cancelled');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.payment_method as enum ('cash', 'upi', 'card', 'other');
exception when duplicate_object then null;
end $$;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role public.app_role not null default 'customer',
  full_name text not null default '',
  phone text,
  is_active boolean not null default true,
  assigned_task text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_profiles_role on public.profiles(role);
create index if not exists idx_profiles_phone on public.profiles(phone);

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

create or replace function public.get_my_role()
returns public.app_role
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select role from public.profiles where id = auth.uid() and is_active = true),
    'customer'::public.app_role
  );
$$;

create or replace function public.is_owner()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.get_my_role() = 'owner';
$$;

create or replace function public.is_staff()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.get_my_role() in ('owner', 'worker');
$$;

create table if not exists public.suppliers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  contact_person text,
  phone text,
  email text,
  address text,
  notes text,
  is_active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

drop trigger if exists trg_suppliers_updated_at on public.suppliers;
create trigger trg_suppliers_updated_at
before update on public.suppliers
for each row execute function public.set_updated_at();

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  sku text not null unique,
  barcode text unique,
  name text not null,
  category text not null default 'General',
  unit text not null default 'pcs',
  cost_price numeric(12, 2) not null default 0 check (cost_price >= 0),
  selling_price numeric(12, 2) not null default 0 check (selling_price >= 0),
  stock_quantity numeric(12, 3) not null default 0 check (stock_quantity >= 0),
  reorder_level numeric(12, 3) not null default 0 check (reorder_level >= 0),
  is_published_online boolean not null default true,
  is_active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_products_name on public.products(name);
create index if not exists idx_products_category on public.products(category);
create index if not exists idx_products_barcode on public.products(barcode);

drop trigger if exists trg_products_updated_at on public.products;
create trigger trg_products_updated_at
before update on public.products
for each row execute function public.set_updated_at();

create table if not exists public.stock_movements (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete restrict,
  movement_type public.stock_movement_type not null,
  quantity_delta numeric(12, 3) not null,
  unit_cost numeric(12, 2) check (unit_cost is null or unit_cost >= 0),
  note text,
  performed_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_stock_movements_product on public.stock_movements(product_id);
create index if not exists idx_stock_movements_created_at on public.stock_movements(created_at desc);

create table if not exists public.purchases (
  id uuid primary key default gen_random_uuid(),
  supplier_id uuid references public.suppliers(id) on delete set null,
  invoice_number text,
  total_amount numeric(12, 2) not null default 0 check (total_amount >= 0),
  purchased_at timestamptz not null default timezone('utc', now()),
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.purchase_items (
  id uuid primary key default gen_random_uuid(),
  purchase_id uuid not null references public.purchases(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete restrict,
  quantity numeric(12, 3) not null check (quantity > 0),
  unit_cost numeric(12, 2) not null check (unit_cost >= 0),
  line_total numeric(12, 2) not null check (line_total >= 0)
);

create table if not exists public.customers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references public.profiles(id) on delete set null,
  full_name text not null,
  phone text not null unique,
  email text,
  delivery_address text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_customers_phone on public.customers(phone);

drop trigger if exists trg_customers_updated_at on public.customers;
create trigger trg_customers_updated_at
before update on public.customers
for each row execute function public.set_updated_at();

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  customer_id uuid not null references public.customers(id) on delete restrict,
  fulfillment_type public.fulfillment_type not null default 'pickup',
  status public.order_status not null default 'pending',
  delivery_address text,
  subtotal numeric(12, 2) not null default 0 check (subtotal >= 0),
  delivery_fee numeric(12, 2) not null default 0 check (delivery_fee >= 0),
  discount_amount numeric(12, 2) not null default 0 check (discount_amount >= 0),
  total_amount numeric(12, 2) not null default 0 check (total_amount >= 0),
  whatsapp_sent_at timestamptz,
  ordered_at timestamptz not null default timezone('utc', now()),
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_orders_customer on public.orders(customer_id);
create index if not exists idx_orders_status on public.orders(status);
create index if not exists idx_orders_ordered_at on public.orders(ordered_at desc);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete restrict,
  quantity numeric(12, 3) not null check (quantity > 0),
  unit_price numeric(12, 2) not null check (unit_price >= 0),
  line_total numeric(12, 2) not null check (line_total >= 0)
);

create table if not exists public.sales (
  id uuid primary key default gen_random_uuid(),
  invoice_number text not null unique,
  customer_id uuid references public.customers(id) on delete set null,
  payment_method public.payment_method not null default 'cash',
  subtotal numeric(12, 2) not null default 0 check (subtotal >= 0),
  discount_amount numeric(12, 2) not null default 0 check (discount_amount >= 0),
  tax_amount numeric(12, 2) not null default 0 check (tax_amount >= 0),
  total_amount numeric(12, 2) not null default 0 check (total_amount >= 0),
  whatsapp_sent_at timestamptz,
  sold_by uuid references public.profiles(id) on delete set null,
  sold_at timestamptz not null default timezone('utc', now()),
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_sales_sold_at on public.sales(sold_at desc);
create index if not exists idx_sales_customer on public.sales(customer_id);

create table if not exists public.sale_items (
  id uuid primary key default gen_random_uuid(),
  sale_id uuid not null references public.sales(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete restrict,
  quantity numeric(12, 3) not null check (quantity > 0),
  unit_cost numeric(12, 2) not null default 0 check (unit_cost >= 0),
  unit_price numeric(12, 2) not null check (unit_price >= 0),
  line_total numeric(12, 2) not null check (line_total >= 0)
);

create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  category text not null,
  title text not null,
  amount numeric(12, 2) not null check (amount >= 0),
  incurred_on date not null default current_date,
  notes text,
  recorded_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_expenses_incurred_on on public.expenses(incurred_on desc);

create table if not exists public.store_settings (
  id integer primary key default 1 check (id = 1),
  store_name text not null default 'MR Trading Co.',
  tagline text not null default 'Your neighborhood store. Now smarter.',
  phone text,
  address text,
  receipt_footer text,
  default_low_stock_threshold numeric(12, 3) not null default 5 check (default_low_stock_threshold >= 0),
  whatsapp_invoices_enabled boolean not null default false,
  updated_at timestamptz not null default timezone('utc', now())
);

insert into public.store_settings (id)
values (1)
on conflict (id) do nothing;

drop trigger if exists trg_store_settings_updated_at on public.store_settings;
create trigger trg_store_settings_updated_at
before update on public.store_settings
for each row execute function public.set_updated_at();

alter table public.profiles enable row level security;
alter table public.suppliers enable row level security;
alter table public.products enable row level security;
alter table public.stock_movements enable row level security;
alter table public.purchases enable row level security;
alter table public.purchase_items enable row level security;
alter table public.customers enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.sales enable row level security;
alter table public.sale_items enable row level security;
alter table public.expenses enable row level security;
alter table public.store_settings enable row level security;

create policy "profiles_select_self_or_owner"
on public.profiles for select
using (id = auth.uid() or public.is_owner());

create policy "profiles_insert_self_customer"
on public.profiles for insert
with check (id = auth.uid() and role = 'customer');

create policy "profiles_update_owner_or_self_safe"
on public.profiles for update
using (public.is_owner() or id = auth.uid())
with check (
  public.is_owner()
  or (
    id = auth.uid()
    and role = (select p.role from public.profiles p where p.id = auth.uid())
  )
);

create policy "suppliers_owner_all"
on public.suppliers for all
using (public.is_owner())
with check (public.is_owner());

create policy "products_select_staff_or_published"
on public.products for select
using (public.is_staff() or (is_active = true and is_published_online = true));

create policy "products_insert_owner"
on public.products for insert
with check (public.is_owner());

create policy "products_update_owner"
on public.products for update
using (public.is_owner())
with check (public.is_owner());

create policy "products_delete_owner"
on public.products for delete
using (public.is_owner());

create policy "stock_movements_select_staff"
on public.stock_movements for select
using (public.is_staff());

create policy "stock_movements_insert_staff"
on public.stock_movements for insert
with check (public.is_staff());

create policy "stock_movements_modify_owner"
on public.stock_movements for update
using (public.is_owner())
with check (public.is_owner());

create policy "stock_movements_delete_owner"
on public.stock_movements for delete
using (public.is_owner());

create policy "purchases_owner_all"
on public.purchases for all
using (public.is_owner())
with check (public.is_owner());

create policy "purchase_items_owner_all"
on public.purchase_items for all
using (public.is_owner())
with check (public.is_owner());

create policy "customers_select_owner_or_self"
on public.customers for select
using (public.is_owner() or user_id = auth.uid());

create policy "customers_insert_owner_or_self"
on public.customers for insert
with check (public.is_owner() or user_id = auth.uid());

create policy "customers_update_owner_or_self"
on public.customers for update
using (public.is_owner() or user_id = auth.uid())
with check (public.is_owner() or user_id = auth.uid());

create policy "customers_delete_owner"
on public.customers for delete
using (public.is_owner());

create policy "orders_select_owner_or_customer"
on public.orders for select
using (
  public.is_owner()
  or exists (
    select 1 from public.customers c
    where c.id = orders.customer_id and c.user_id = auth.uid()
  )
);

create policy "orders_insert_owner_or_customer"
on public.orders for insert
with check (
  public.is_owner()
  or exists (
    select 1 from public.customers c
    where c.id = orders.customer_id and c.user_id = auth.uid()
  )
);

create policy "orders_update_owner"
on public.orders for update
using (public.is_owner())
with check (public.is_owner());

create policy "orders_delete_owner"
on public.orders for delete
using (public.is_owner());

create policy "order_items_select_owner_or_customer"
on public.order_items for select
using (
  public.is_owner()
  or exists (
    select 1
    from public.orders o
    join public.customers c on c.id = o.customer_id
    where o.id = order_items.order_id and c.user_id = auth.uid()
  )
);

create policy "order_items_insert_owner_or_customer"
on public.order_items for insert
with check (
  public.is_owner()
  or exists (
    select 1
    from public.orders o
    join public.customers c on c.id = o.customer_id
    where o.id = order_items.order_id and c.user_id = auth.uid()
  )
);

create policy "sales_select_owner_or_customer"
on public.sales for select
using (
  public.is_owner()
  or (
    customer_id is not null
    and exists (
      select 1 from public.customers c
      where c.id = sales.customer_id and c.user_id = auth.uid()
    )
  )
);

create policy "sales_insert_owner"
on public.sales for insert
with check (public.is_owner());

create policy "sales_update_owner"
on public.sales for update
using (public.is_owner())
with check (public.is_owner());

create policy "sales_delete_owner"
on public.sales for delete
using (public.is_owner());

create policy "sale_items_select_owner_or_customer"
on public.sale_items for select
using (
  public.is_owner()
  or exists (
    select 1
    from public.sales s
    join public.customers c on c.id = s.customer_id
    where s.id = sale_items.sale_id and c.user_id = auth.uid()
  )
);

create policy "sale_items_insert_owner"
on public.sale_items for insert
with check (public.is_owner());

create policy "expenses_owner_all"
on public.expenses for all
using (public.is_owner())
with check (public.is_owner());

create policy "store_settings_select_authenticated"
on public.store_settings for select
using (auth.uid() is not null);

create policy "store_settings_update_owner"
on public.store_settings for update
using (public.is_owner())
with check (public.is_owner());
