-- Fraktal 3D — rol MANAGER (Gestor)
-- Permisos del gestor: catálogo de su tenant, pedidos (leer/cambiar estado),
-- documentos de su tenant y lectura de perfiles. Sin pagos ni gestión de empresas.

-- ============================================================
-- a) Rol MANAGER
-- ============================================================
insert into public.roles (name)
values ('MANAGER')
on conflict (name) do nothing;

-- ============================================================
-- b) Helper de RLS
-- ============================================================
create or replace function public.is_tenant_manager()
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
      and r.name = 'MANAGER'
      and coalesce(p.is_active, true)
  );
$$;

revoke all on function public.is_tenant_manager() from public;
revoke all on function public.is_tenant_manager() from anon;
grant execute on function public.is_tenant_manager() to authenticated;

-- ============================================================
-- c) Policies del gestor
-- ============================================================
drop policy if exists products_manage_manager on public.products;
create policy products_manage_manager on public.products
for all to authenticated
using (public.is_tenant_manager() and client_id = public.current_client_id())
with check (public.is_tenant_manager() and client_id = public.current_client_id());

drop policy if exists categories_manage_manager on public.product_categories;
create policy categories_manage_manager on public.product_categories
for all to authenticated
using (public.is_tenant_manager() and client_id = public.current_client_id())
with check (public.is_tenant_manager() and client_id = public.current_client_id());

drop policy if exists orders_read_manager on public.orders;
create policy orders_read_manager on public.orders
for select to authenticated
using (public.is_tenant_manager() and client_id = public.current_client_id());

drop policy if exists orders_update_manager on public.orders;
create policy orders_update_manager on public.orders
for update to authenticated
using (public.is_tenant_manager() and client_id = public.current_client_id())
with check (public.is_tenant_manager() and client_id = public.current_client_id());

drop policy if exists profiles_read_manager on public.profiles;
create policy profiles_read_manager on public.profiles
for select to authenticated
using (public.is_tenant_manager() and client_id = public.current_client_id());

-- El gestor no debe poder leer el listado de empresas.
drop policy if exists clients_hide_manager on public.clients;
create policy clients_hide_manager on public.clients
as restrictive for select to authenticated
using (not public.is_tenant_manager());

-- ============================================================
-- d) Acceso a pedidos para manager en su tenant
-- ============================================================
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
        or (
          (public.is_tenant_admin() or public.is_tenant_manager())
          and o.client_id = public.current_client_id()
        )
      )
  );
$$;

-- ============================================================
-- e) Documentos: tabla y storage con manager
-- ============================================================
drop policy if exists documents_access on public.documents;
create policy documents_access on public.documents
for all to authenticated
using (
  public.is_f3d()
  or (
    client_id = public.current_client_id()
    and (
      user_id = (select auth.uid())
      or public.is_tenant_admin()
      or public.is_tenant_manager()
    )
  )
)
with check (
  public.is_f3d()
  or (
    client_id = public.current_client_id()
    and (
      user_id = (select auth.uid())
      or public.is_tenant_admin()
      or public.is_tenant_manager()
    )
  )
);

drop policy if exists documents_access on storage.objects;
create policy documents_access on storage.objects
for all to authenticated
using (
  bucket_id = 'documents'
  and (
    public.is_f3d()
    or (
      (storage.foldername(name))[1] = public.current_client_id()::text
      and (
        owner = (select auth.uid())
        or public.is_tenant_admin()
        or public.is_tenant_manager()
      )
    )
  )
)
with check (
  bucket_id = 'documents'
  and (
    public.is_f3d()
    or (
      (storage.foldername(name))[1] = public.current_client_id()::text
      and (
        owner = (select auth.uid())
        or public.is_tenant_admin()
        or public.is_tenant_manager()
      )
    )
  )
);

-- ============================================================
-- f) Imágenes de producto: manager en la carpeta de su tenant
-- ============================================================
drop policy if exists products_manage on storage.objects;
create policy products_manage on storage.objects
for all to authenticated
using (
  bucket_id = 'products'
  and (
    public.is_f3d()
    or (
      (public.is_tenant_admin() or public.is_tenant_manager())
      and (storage.foldername(name))[1] = public.current_client_id()::text
    )
  )
)
with check (
  bucket_id = 'products'
  and (
    public.is_f3d()
    or (
      (public.is_tenant_admin() or public.is_tenant_manager())
      and (storage.foldername(name))[1] = public.current_client_id()::text
    )
  )
);

-- ============================================================
-- g) Protección de perfiles: ADMIN puede asignar MANAGER
-- ============================================================
create or replace function public.protect_profile_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_role_name text;
begin
  if (select auth.uid()) is null then
    return new;
  end if;

  if public.is_f3d() then
    return new;
  end if;

  if public.is_tenant_admin() then
    if new.client_id is distinct from old.client_id then
      raise exception 'Un administrador de tienda no puede mover perfiles entre tenants';
    end if;

    if new.id_role is distinct from old.id_role then
      select r.name into v_role_name
      from public.roles r
      where r.id_role = new.id_role;

      if v_role_name is null or v_role_name not in ('ADMIN', 'CUSTOMER', 'MANAGER') then
        raise exception 'Un administrador de tienda solo puede asignar roles ADMIN, CUSTOMER o MANAGER';
      end if;
    end if;

    return new;
  end if;

  if new.id_role is distinct from old.id_role
     or new.client_id is distinct from old.client_id
     or new.is_active is distinct from old.is_active then
    raise exception 'No tienes permiso para cambiar rol, tenant o estado del perfil';
  end if;

  return new;
end;
$$;

create or replace function public.protect_profile_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_customer_role uuid;
  v_role_name text;
begin
  if (select auth.uid()) is null then
    return new;
  end if;

  if public.is_f3d() then
    return new;
  end if;

  if public.is_tenant_admin() then
    if new.client_id is distinct from public.current_client_id() then
      raise exception 'Un administrador de tienda solo puede crear perfiles en su tenant';
    end if;

    select r.name into v_role_name
    from public.roles r
    where r.id_role = new.id_role;

    if v_role_name is null or v_role_name not in ('ADMIN', 'CUSTOMER', 'MANAGER') then
      raise exception 'Un administrador de tienda solo puede asignar roles ADMIN, CUSTOMER o MANAGER';
    end if;

    return new;
  end if;

  select r.id_role into v_customer_role
  from public.roles r
  where r.name = 'CUSTOMER';

  if v_customer_role is null then
    raise exception 'El rol CUSTOMER no existe';
  end if;

  new.id_role := v_customer_role;
  new.is_active := true;
  return new;
end;
$$;

-- ============================================================
-- h) place_order: notifica a ADMIN y MANAGER del tenant
-- ============================================================
create or replace function public.place_order(
  p_items jsonb,
  p_notes text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := (select auth.uid());
  v_client_id uuid;
  v_order_id uuid;
  v_order_number text;
  v_total numeric(12,2);
  v_item jsonb;
  v_product_id uuid;
  v_quantity integer;
  v_price numeric(12,2);
  v_stock integer;
  v_is_active boolean;
  v_product_client uuid;
  v_rows integer;
begin
  if v_uid is null then
    raise exception 'Debes iniciar sesión para crear un pedido';
  end if;

  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'El pedido debe incluir al menos un producto';
  end if;

  select p.client_id into v_client_id
  from public.profiles p
  where p.id = v_uid and coalesce(p.is_active, true);

  if not found or v_client_id is null then
    raise exception 'El usuario no tiene un tenant asignado o está inactivo';
  end if;

  insert into public.orders (client_id, customer_id, status, subtotal, shipping, total, notes)
  values (v_client_id, v_uid, 'PENDING', 0, 0, 0, p_notes)
  returning id_order, order_number into v_order_id, v_order_number;

  for v_item in select value from jsonb_array_elements(p_items)
  loop
    if jsonb_typeof(v_item) <> 'object' or not (v_item ? 'product_id') or not (v_item ? 'quantity') then
      raise exception 'Cada ítem debe incluir product_id y quantity';
    end if;

    v_product_id := (v_item->>'product_id')::uuid;
    v_quantity := (v_item->>'quantity')::integer;

    if v_quantity is null or v_quantity <= 0 then
      raise exception 'La cantidad debe ser mayor a cero';
    end if;

    select p.price, p.stock, p.is_active, p.client_id
    into v_price, v_stock, v_is_active, v_product_client
    from public.products p
    where p.id_product = v_product_id
    for update;

    if not found then
      raise exception 'Producto no encontrado: %', v_product_id;
    end if;
    if v_product_client is distinct from v_client_id then
      raise exception 'El producto % no pertenece a tu tienda', v_product_id;
    end if;
    if not coalesce(v_is_active, true) then
      raise exception 'El producto % no está activo', v_product_id;
    end if;
    if v_stock < v_quantity then
      raise exception 'Stock insuficiente para el producto %', v_product_id;
    end if;

    update public.products
    set stock = stock - v_quantity, updated_at = now()
    where id_product = v_product_id
      and client_id = v_client_id
      and coalesce(is_active, true)
      and stock >= v_quantity;

    get diagnostics v_rows = row_count;
    if v_rows = 0 then
      raise exception 'No se pudo descontar stock para el producto %', v_product_id;
    end if;

    insert into public.order_items (order_id, product_id, quantity, unit_price, customization)
    values (
      v_order_id, v_product_id, v_quantity, v_price,
      case when v_item ? 'customization' and jsonb_typeof(v_item->'customization') <> 'null'
           then v_item->'customization' else null end
    );
  end loop;

  select o.total into v_total from public.orders o where o.id_order = v_order_id;

  insert into public.notifications (client_id, user_id, title, message, type, audience, link)
  select v_client_id, p.id, 'Nuevo pedido recibido', 'Se recibió el pedido ' || v_order_number || '.', 'info', 'TENANT_ADMIN', '/orders'
  from public.profiles p
  join public.roles r on r.id_role = p.id_role
  where p.client_id = v_client_id
    and coalesce(p.is_active, true)
    and r.name in ('ADMIN', 'MANAGER');

  return jsonb_build_object('id_order', v_order_id, 'order_number', v_order_number, 'total', v_total);
end;
$$;
