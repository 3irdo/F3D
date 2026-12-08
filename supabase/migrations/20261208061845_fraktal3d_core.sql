-- Fraktal 3D — core schema
-- Project: F3DB (smzexmtukiagkvduyigt)
-- PostgreSQL / Supabase

create extension if not exists pgcrypto;

-- ============================================================
-- Enums
-- ============================================================
create type public.order_status as enum (
  'PENDING', 'CONFIRMED', 'IN_PRODUCTION', 'READY', 'SHIPPED', 'DELIVERED', 'CANCELLED'
);
create type public.subscription_status as enum ('TRIAL', 'ACTIVE', 'PAST_DUE', 'CANCELLED');
create type public.configuration_status as enum ('DRAFT', 'READY', 'ARCHIVED');
create type public.payment_status as enum ('PENDING', 'PAID', 'FAILED', 'REFUNDED');
create type public.payment_type as enum ('SUBSCRIPTION', 'ORDER', 'STL_DOWNLOAD');
create type public.payment_method_type as enum ('CASH', 'TRANSFER', 'CARD', 'ONLINE');
create type public.document_type as enum ('INVOICE', 'CONTRACT', 'SPEC', 'OTHER');
create type public.notification_type as enum ('info', 'success', 'warning', 'error');
create type public.notification_audience as enum ('USER', 'TENANT_ADMIN', 'F3D');
create type public.production_status as enum ('QUEUED', 'PRINTING', 'POST_PROCESSING', 'DONE', 'CANCELLED');

-- ============================================================
-- Roles
-- ============================================================
create table public.roles (
  id_role uuid primary key default gen_random_uuid(),
  name text not null unique,
  created_at timestamptz not null default now()
);

-- ============================================================
-- Tenants / tiendas 3D
-- ============================================================
create table public.clients (
  id_client uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  legal_name text,
  description text,
  logo_url text,
  primary_color varchar(16),
  secondary_color varchar(16),
  website text,
  city text default 'Medellín',
  country text default 'Colombia',
  contact_email text,
  is_active boolean not null default true,
  allow_configurator boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ============================================================
-- Perfiles (auth.users)
-- ============================================================
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  client_id uuid references public.clients(id_client) on delete set null,
  id_role uuid not null references public.roles(id_role),
  first_name text not null,
  last_name text,
  phone text,
  email text unique,
  image_url text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ============================================================
-- Planes y suscripciones B2B
-- ============================================================
create table public.plans (
  id_plan uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  description text,
  price_monthly numeric(12,2) not null default 0,
  currency char(3) not null default 'COP',
  max_products integer,
  max_monthly_orders integer,
  features jsonb,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.subscriptions (
  id_subscription uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id_client) on delete cascade,
  plan_id uuid not null references public.plans(id_plan),
  status public.subscription_status not null default 'TRIAL',
  starts_at date not null,
  current_period_end date,
  cancelled_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ============================================================
-- Catálogo
-- ============================================================
create table public.product_categories (
  id_category uuid primary key default gen_random_uuid(),
  client_id uuid references public.clients(id_client) on delete cascade,
  name text not null,
  slug text not null,
  description text,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (client_id, slug)
);

create table public.products (
  id_product uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id_client) on delete cascade,
  category_id uuid references public.product_categories(id_category) on delete set null,
  name text not null,
  slug text,
  sku text,
  description text,
  price numeric(12,2) not null,
  currency char(3) not null default 'COP',
  stock integer not null default 0,
  image_url text,
  material text,
  dimensions jsonb,
  print_time_hours numeric(6,2),
  stl_file_url text,
  is_customizable boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (client_id, slug),
  constraint products_price_nonnegative check (price >= 0),
  constraint products_stock_nonnegative check (stock >= 0)
);

-- ============================================================
-- Pedidos
-- ============================================================
create table public.orders (
  id_order uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id_client) on delete cascade,
  customer_id uuid not null references public.profiles(id) on delete restrict,
  order_number text not null unique default (
    'F3D-' || to_char(now(), 'YYYYMMDD') || '-' || substr(gen_random_uuid()::text, 1, 6)
  ),
  status public.order_status not null default 'PENDING',
  subtotal numeric(12,2) not null default 0,
  shipping numeric(12,2) not null default 0,
  total numeric(12,2) not null default 0,
  currency char(3) not null default 'COP',
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint orders_total_nonnegative check (total >= 0)
);

create table public.order_items (
  id_order_item uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id_order) on delete cascade,
  product_id uuid not null references public.products(id_product),
  quantity integer not null check (quantity > 0),
  unit_price numeric(12,2) not null check (unit_price >= 0),
  customization jsonb,
  subtotal numeric(12,2) not null default 0,
  created_at timestamptz not null default now()
);

-- ============================================================
-- Pagos
-- ============================================================
create table public.payments (
  id_payment uuid primary key default gen_random_uuid(),
  client_id uuid references public.clients(id_client) on delete set null,
  user_id uuid not null references public.profiles(id) on delete cascade,
  amount numeric(12,2) not null check (amount > 0),
  currency char(3) not null default 'COP',
  payment_method public.payment_method_type not null default 'CARD',
  status public.payment_status not null default 'PENDING',
  payment_type public.payment_type not null default 'ORDER',
  concept text,
  provider text,
  provider_reference text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ============================================================
-- Documentos
-- ============================================================
create table public.documents (
  id_document uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id_client) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  file_name text not null,
  file_type text not null,
  size_bytes integer not null default 0,
  file_url text,
  storage_path text,
  document_type public.document_type not null default 'OTHER',
  is_public boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ============================================================
-- Notificaciones
-- ============================================================
create table public.notifications (
  id_notification uuid primary key default gen_random_uuid(),
  client_id uuid references public.clients(id_client) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  message text not null,
  type public.notification_type not null default 'info',
  audience public.notification_audience not null default 'USER',
  is_read boolean not null default false,
  link text,
  created_at timestamptz not null default now()
);

-- ============================================================
-- Configurador B2C y STL
-- ============================================================
create table public.shelf_configurations (
  id_configuration uuid primary key default gen_random_uuid(),
  client_id uuid references public.clients(id_client) on delete set null,
  user_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  width_cm numeric(8,2) not null check (width_cm > 0),
  height_cm numeric(8,2) not null check (height_cm > 0),
  depth_cm numeric(8,2) not null check (depth_cm > 0),
  levels integer not null default 3 check (levels > 0),
  column_count integer not null default 3 check (column_count > 0),
  material text not null default 'PETG',
  color text,
  modules jsonb,
  status public.configuration_status not null default 'DRAFT',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.stl_files (
  id_stl uuid primary key default gen_random_uuid(),
  configuration_id uuid not null references public.shelf_configurations(id_configuration) on delete cascade,
  storage_path text not null,
  file_name text not null,
  size_bytes bigint not null default 0,
  checksum text,
  version integer not null default 1,
  created_at timestamptz not null default now()
);

create table public.stl_downloads (
  id_download uuid primary key default gen_random_uuid(),
  configuration_id uuid not null references public.shelf_configurations(id_configuration) on delete cascade,
  stl_id uuid not null references public.stl_files(id_stl) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  payment_id uuid references public.payments(id_payment) on delete set null,
  price numeric(12,2) not null default 0,
  download_count integer not null default 0,
  last_downloaded_at timestamptz,
  created_at timestamptz not null default now()
);

-- ============================================================
-- Producción y auditoría
-- ============================================================
create table public.production_jobs (
  id_job uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id_client) on delete cascade,
  order_id uuid not null references public.orders(id_order) on delete cascade,
  assigned_to uuid references public.profiles(id) on delete set null,
  status public.production_status not null default 'QUEUED',
  due_date date,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.audit_log (
  id_log uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  client_id uuid references public.clients(id_client) on delete set null,
  action text not null,
  entity text not null,
  entity_id uuid,
  metadata jsonb,
  created_at timestamptz not null default now()
);

-- ============================================================
-- Índices
-- ============================================================
create index idx_profiles_client on public.profiles(client_id);
create index idx_profiles_role on public.profiles(id_role);
create index idx_clients_active on public.clients(is_active);
create index idx_products_client_active on public.products(client_id, is_active);
create index idx_products_category on public.products(category_id);
create index idx_categories_client on public.product_categories(client_id);
create index idx_subscriptions_client_status on public.subscriptions(client_id, status);
create index idx_subscriptions_plan on public.subscriptions(plan_id);
create index idx_orders_client_status_created on public.orders(client_id, status, created_at desc);
create index idx_orders_customer on public.orders(customer_id);
create index idx_order_items_order on public.order_items(order_id);
create index idx_order_items_product on public.order_items(product_id);
create index idx_payments_client_status on public.payments(client_id, status, created_at desc);
create index idx_payments_user on public.payments(user_id);
create index idx_documents_client on public.documents(client_id);
create index idx_documents_user on public.documents(user_id);
create index idx_notifications_user_read on public.notifications(user_id, is_read, created_at desc);
create index idx_notifications_client on public.notifications(client_id);
create index idx_configurations_user_status on public.shelf_configurations(user_id, status);
create index idx_configurations_client on public.shelf_configurations(client_id);
create index idx_stl_files_configuration on public.stl_files(configuration_id);
create index idx_stl_downloads_user on public.stl_downloads(user_id);
create index idx_stl_downloads_configuration on public.stl_downloads(configuration_id);
create index idx_jobs_client_status on public.production_jobs(client_id, status);
create index idx_jobs_order on public.production_jobs(order_id);
create index idx_audit_actor on public.audit_log(actor_id);
create index idx_audit_client on public.audit_log(client_id);

-- ============================================================
-- Funciones
-- ============================================================
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function public.is_f3d()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles p
    join public.roles r on r.id_role = p.id_role
    where p.id = (select auth.uid())
      and r.name = 'F3D'
      and coalesce(p.is_active, true)
  );
$$;

create or replace function public.current_client_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select p.client_id
  from public.profiles p
  where p.id = (select auth.uid())
  limit 1;
$$;

create or replace function public.is_tenant_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles p
    join public.roles r on r.id_role = p.id_role
    where p.id = (select auth.uid())
      and r.name = 'ADMIN'
      and coalesce(p.is_active, true)
  );
$$;

create or replace function public.can_access_order(p_order uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.orders o
    where o.id_order = p_order
      and (
        o.customer_id = (select auth.uid())
        or public.is_f3d()
        or (public.is_tenant_admin() and o.client_id = public.current_client_id())
      )
  );
$$;

create or replace function public.can_manage_order(p_order uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.is_f3d() or exists (
    select 1
    from public.orders o
    where o.id_order = p_order
      and public.is_tenant_admin()
      and o.client_id = public.current_client_id()
  );
$$;

create or replace function public.can_access_configuration(p_configuration uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.shelf_configurations c
    where c.id_configuration = p_configuration
      and (
        c.user_id = (select auth.uid())
        or public.is_f3d()
        or (public.is_tenant_admin() and c.client_id = public.current_client_id())
      )
  );
$$;

create or replace function public.can_manage_configuration(p_configuration uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.is_f3d() or exists (
    select 1
    from public.shelf_configurations c
    where c.id_configuration = p_configuration
      and public.is_tenant_admin()
      and c.client_id = public.current_client_id()
  );
$$;

create or replace function public.set_order_item_subtotal()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.subtotal = round(new.quantity * new.unit_price, 2);
  return new;
end;
$$;

create or replace function public.recalculate_order_totals()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order uuid;
  v_subtotal numeric(12,2);
begin
  v_order := coalesce(new.order_id, old.order_id);

  select coalesce(sum(quantity * unit_price), 0)
  into v_subtotal
  from public.order_items
  where order_id = v_order;

  update public.orders o
  set subtotal = v_subtotal,
      total = v_subtotal + o.shipping,
      updated_at = now()
  where o.id_order = v_order;

  return null;
end;
$$;

create or replace function public.protect_profile_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if (new.id_role is distinct from old.id_role or new.client_id is distinct from old.client_id)
     and (select auth.uid()) is not null
     and not public.is_f3d() then
    raise exception 'Solo F3D puede cambiar id_role o client_id';
  end if;
  return new;
end;
$$;

-- ============================================================
-- Triggers
-- ============================================================
create trigger trg_clients_updated_at before update on public.clients
for each row execute function public.set_updated_at();
create trigger trg_profiles_updated_at before update on public.profiles
for each row execute function public.set_updated_at();
create trigger trg_products_updated_at before update on public.products
for each row execute function public.set_updated_at();
create trigger trg_subscriptions_updated_at before update on public.subscriptions
for each row execute function public.set_updated_at();
create trigger trg_orders_updated_at before update on public.orders
for each row execute function public.set_updated_at();
create trigger trg_payments_updated_at before update on public.payments
for each row execute function public.set_updated_at();
create trigger trg_documents_updated_at before update on public.documents
for each row execute function public.set_updated_at();
create trigger trg_configurations_updated_at before update on public.shelf_configurations
for each row execute function public.set_updated_at();
create trigger trg_jobs_updated_at before update on public.production_jobs
for each row execute function public.set_updated_at();

create trigger trg_order_item_subtotal before insert or update on public.order_items
for each row execute function public.set_order_item_subtotal();
create trigger trg_order_totals after insert or update or delete on public.order_items
for each row execute function public.recalculate_order_totals();
create trigger trg_protect_profile_fields before update on public.profiles
for each row execute function public.protect_profile_fields();

-- ============================================================
-- Permisos de funciones usadas por RLS
-- ============================================================
revoke all on function public.is_f3d() from public;
revoke all on function public.current_client_id() from public;
revoke all on function public.is_tenant_admin() from public;
revoke all on function public.can_access_order(uuid) from public;
revoke all on function public.can_manage_order(uuid) from public;
revoke all on function public.can_access_configuration(uuid) from public;
revoke all on function public.can_manage_configuration(uuid) from public;

grant execute on function public.is_f3d() to authenticated;
grant execute on function public.current_client_id() to authenticated;
grant execute on function public.is_tenant_admin() to authenticated;
grant execute on function public.can_access_order(uuid) to authenticated;
grant execute on function public.can_manage_order(uuid) to authenticated;
grant execute on function public.can_access_configuration(uuid) to authenticated;
grant execute on function public.can_manage_configuration(uuid) to authenticated;

-- ============================================================
-- Vistas de compatibilidad (opcional durante la transición)
-- ============================================================
create view public.sales
with (security_invoker = true)
as
select
  id_order as id_sale,
  client_id,
  customer_id as id_user,
  total,
  created_at
from public.orders;

create view public.sale_details
with (security_invoker = true)
as
select
  order_id as id_sale,
  product_id as id_product,
  quantity,
  unit_price
from public.order_items;

create view public.memberships
with (security_invoker = true)
as
select
  id_subscription as id_membership,
  client_id,
  null::uuid as id_user,
  plan_id::text as type,
  starts_at as start_date,
  current_period_end as end_date,
  status::text as status,
  created_at
from public.subscriptions;
