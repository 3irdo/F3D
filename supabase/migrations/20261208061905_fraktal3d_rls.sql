-- Fraktal 3D — RLS, permisos y storage
-- Depende de: 202612080001_fraktal3d_core.sql

alter table public.roles enable row level security;
alter table public.clients enable row level security;
alter table public.profiles enable row level security;
alter table public.plans enable row level security;
alter table public.subscriptions enable row level security;
alter table public.product_categories enable row level security;
alter table public.products enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.payments enable row level security;
alter table public.documents enable row level security;
alter table public.notifications enable row level security;
alter table public.shelf_configurations enable row level security;
alter table public.stl_files enable row level security;
alter table public.stl_downloads enable row level security;
alter table public.production_jobs enable row level security;
alter table public.audit_log enable row level security;

-- ============================================================
-- Roles y tenants
-- ============================================================
create policy roles_read on public.roles
for select to anon, authenticated
using (true);

create policy clients_read_active on public.clients
for select to anon, authenticated
using (is_active);

create policy clients_manage_f3d on public.clients
for all to authenticated
using (public.is_f3d())
with check (public.is_f3d());

create policy clients_update_admin on public.clients
for update to authenticated
using (public.is_tenant_admin() and id_client = public.current_client_id())
with check (public.is_tenant_admin() and id_client = public.current_client_id());

-- ============================================================
-- Perfiles
-- ============================================================
create policy profiles_read on public.profiles
for select to authenticated
using (
  id = (select auth.uid())
  or public.is_f3d()
  or (public.is_tenant_admin() and client_id = public.current_client_id())
);

create policy profiles_insert_self on public.profiles
for insert to authenticated
with check (id = (select auth.uid()) or public.is_f3d());

create policy profiles_update on public.profiles
for update to authenticated
using (
  id = (select auth.uid())
  or public.is_f3d()
  or (public.is_tenant_admin() and client_id = public.current_client_id())
)
with check (
  id = (select auth.uid())
  or public.is_f3d()
  or (public.is_tenant_admin() and client_id = public.current_client_id())
);

create policy profiles_delete_f3d on public.profiles
for delete to authenticated
using (public.is_f3d());

-- ============================================================
-- Planes y suscripciones
-- ============================================================
create policy plans_read_active on public.plans
for select to anon, authenticated
using (is_active);

create policy plans_manage_f3d on public.plans
for all to authenticated
using (public.is_f3d())
with check (public.is_f3d());

create policy subscriptions_read on public.subscriptions
for select to authenticated
using (
  public.is_f3d()
  or (public.is_tenant_admin() and client_id = public.current_client_id())
);

create policy subscriptions_update_admin on public.subscriptions
for update to authenticated
using (
  public.is_f3d()
  or (public.is_tenant_admin() and client_id = public.current_client_id())
)
with check (
  public.is_f3d()
  or (public.is_tenant_admin() and client_id = public.current_client_id())
);

create policy subscriptions_manage_f3d on public.subscriptions
for all to authenticated
using (public.is_f3d())
with check (public.is_f3d());

-- ============================================================
-- Catálogo
-- ============================================================
create policy categories_read_active on public.product_categories
for select to anon, authenticated
using (is_active);

create policy categories_manage_f3d on public.product_categories
for all to authenticated
using (public.is_f3d())
with check (public.is_f3d());

create policy categories_manage_admin on public.product_categories
for all to authenticated
using (public.is_tenant_admin() and client_id = public.current_client_id())
with check (public.is_tenant_admin() and client_id = public.current_client_id());

create policy products_read_active on public.products
for select to anon, authenticated
using (is_active);

create policy products_manage_f3d on public.products
for all to authenticated
using (public.is_f3d())
with check (public.is_f3d());

create policy products_manage_admin on public.products
for all to authenticated
using (public.is_tenant_admin() and client_id = public.current_client_id())
with check (public.is_tenant_admin() and client_id = public.current_client_id());

-- ============================================================
-- Pedidos
-- ============================================================
create policy orders_read on public.orders
for select to authenticated
using (
  customer_id = (select auth.uid())
  or public.is_f3d()
  or (public.is_tenant_admin() and client_id = public.current_client_id())
);

create policy orders_insert on public.orders
for insert to authenticated
with check (
  customer_id = (select auth.uid())
  or public.is_f3d()
  or (public.is_tenant_admin() and client_id = public.current_client_id())
);

create policy orders_update_admin on public.orders
for update to authenticated
using (
  public.is_f3d()
  or (public.is_tenant_admin() and client_id = public.current_client_id())
)
with check (
  public.is_f3d()
  or (public.is_tenant_admin() and client_id = public.current_client_id())
);

create policy orders_delete_f3d on public.orders
for delete to authenticated
using (public.is_f3d());

create policy order_items_read on public.order_items
for select to authenticated
using (public.can_access_order(order_id));

create policy order_items_insert on public.order_items
for insert to authenticated
with check (public.can_access_order(order_id));

create policy order_items_update on public.order_items
for update to authenticated
using (public.can_manage_order(order_id))
with check (public.can_manage_order(order_id));

create policy order_items_delete on public.order_items
for delete to authenticated
using (public.can_manage_order(order_id));

-- ============================================================
-- Pagos
-- ============================================================
create policy payments_read on public.payments
for select to authenticated
using (
  user_id = (select auth.uid())
  or public.is_f3d()
  or (public.is_tenant_admin() and client_id = public.current_client_id())
);

create policy payments_insert on public.payments
for insert to authenticated
with check (
  (user_id = (select auth.uid()) and status = 'PENDING')
  or public.is_f3d()
  or (public.is_tenant_admin() and client_id = public.current_client_id())
);

create policy payments_update_admin on public.payments
for update to authenticated
using (
  public.is_f3d()
  or (public.is_tenant_admin() and client_id = public.current_client_id())
)
with check (
  public.is_f3d()
  or (public.is_tenant_admin() and client_id = public.current_client_id())
);

create policy payments_delete_f3d on public.payments
for delete to authenticated
using (public.is_f3d());

-- ============================================================
-- Documentos
-- ============================================================
create policy documents_access on public.documents
for all to authenticated
using (
  user_id = (select auth.uid())
  or public.is_f3d()
  or (public.is_tenant_admin() and client_id = public.current_client_id())
)
with check (
  user_id = (select auth.uid())
  or public.is_f3d()
  or (public.is_tenant_admin() and client_id = public.current_client_id())
);

-- ============================================================
-- Notificaciones
-- ============================================================
create policy notifications_read_own on public.notifications
for select to authenticated
using (user_id = (select auth.uid()));

create policy notifications_update_own on public.notifications
for update to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

create policy notifications_delete_own on public.notifications
for delete to authenticated
using (user_id = (select auth.uid()));

create policy notifications_insert on public.notifications
for insert to authenticated
with check (
  user_id = (select auth.uid())
  or public.is_f3d()
  or (public.is_tenant_admin() and client_id = public.current_client_id())
);

-- ============================================================
-- Configurador y STL
-- ============================================================
create policy configurations_access on public.shelf_configurations
for all to authenticated
using (
  user_id = (select auth.uid())
  or public.is_f3d()
  or (public.is_tenant_admin() and client_id = public.current_client_id())
)
with check (
  user_id = (select auth.uid())
  or public.is_f3d()
  or (public.is_tenant_admin() and client_id = public.current_client_id())
);

create policy stl_files_read on public.stl_files
for select to authenticated
using (public.can_access_configuration(configuration_id));

create policy stl_files_manage on public.stl_files
for all to authenticated
using (public.can_manage_configuration(configuration_id))
with check (public.can_manage_configuration(configuration_id));

create policy stl_downloads_access on public.stl_downloads
for all to authenticated
using (public.can_access_configuration(configuration_id))
with check (public.can_access_configuration(configuration_id));

-- ============================================================
-- Producción y auditoría
-- ============================================================
create policy jobs_read on public.production_jobs
for select to authenticated
using (
  public.is_f3d()
  or (public.is_tenant_admin() and client_id = public.current_client_id())
);

create policy jobs_write on public.production_jobs
for all to authenticated
using (
  public.is_f3d()
  or (public.is_tenant_admin() and client_id = public.current_client_id())
)
with check (
  public.is_f3d()
  or (public.is_tenant_admin() and client_id = public.current_client_id())
);

create policy audit_read on public.audit_log
for select to authenticated
using (
  public.is_f3d()
  or (public.is_tenant_admin() and client_id = public.current_client_id())
);

-- ============================================================
-- Storage
-- ============================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('products', 'products', true, 5242880, array['image/png', 'image/jpeg', 'image/webp', 'image/gif']::text[]),
  ('avatars', 'avatars', true, 5242880, array['image/png', 'image/jpeg', 'image/webp', 'image/gif']::text[]),
  ('documents', 'documents', false, 10485760, array['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'image/png', 'image/jpeg', 'image/webp']::text[]),
  ('stl', 'stl', false, 52428800, array['model/stl', 'application/sla', 'application/octet-stream']::text[])
on conflict (id) do nothing;

create policy products_public_read on storage.objects
for select to anon, authenticated
using (bucket_id = 'products');

create policy products_manage on storage.objects
for all to authenticated
using (
  bucket_id = 'products'
  and (
    public.is_f3d()
    or (
      public.is_tenant_admin()
      and (storage.foldername(name))[1] = public.current_client_id()::text
    )
  )
)
with check (
  bucket_id = 'products'
  and (
    public.is_f3d()
    or (
      public.is_tenant_admin()
      and (storage.foldername(name))[1] = public.current_client_id()::text
    )
  )
);

create policy avatars_public_read on storage.objects
for select to anon, authenticated
using (bucket_id = 'avatars');

create policy avatars_owner_write on storage.objects
for all to authenticated
using (
  bucket_id = 'avatars'
  and (
    public.is_f3d()
    or owner = (select auth.uid())
  )
)
with check (
  bucket_id = 'avatars'
  and (
    public.is_f3d()
    or owner = (select auth.uid())
  )
);

create policy documents_access on storage.objects
for all to authenticated
using (
  bucket_id = 'documents'
  and (
    public.is_f3d()
    or owner = (select auth.uid())
    or (
      public.is_tenant_admin()
      and (storage.foldername(name))[1] = public.current_client_id()::text
    )
  )
)
with check (
  bucket_id = 'documents'
  and (
    public.is_f3d()
    or owner = (select auth.uid())
    or (
      public.is_tenant_admin()
      and (storage.foldername(name))[1] = public.current_client_id()::text
    )
  )
);

create policy stl_owner_read on storage.objects
for select to authenticated
using (
  bucket_id = 'stl'
  and (
    public.is_f3d()
    or (storage.foldername(name))[1] = (select auth.uid())::text
  )
);

create policy stl_f3d_manage on storage.objects
for all to authenticated
using (bucket_id = 'stl' and public.is_f3d())
with check (bucket_id = 'stl' and public.is_f3d());
