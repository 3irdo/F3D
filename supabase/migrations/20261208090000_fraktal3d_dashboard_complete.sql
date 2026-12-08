-- Fraktal 3D — dashboard completion (Fase 1)
-- Depende de: 20261208061845_fraktal3d_core.sql, 20261208061905_fraktal3d_rls.sql,
--             20261208061935_fraktal3d_security_hardening.sql
-- Objetivo: endurecer la protección de perfiles, permitir borrado de pagos al
-- ADMIN del tenant y añadir los índices que usa el dashboard.

-- ============================================================
-- 1. Protección de perfiles en UPDATE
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
  -- Sin sesión (service role / SQL directo) no se aplican reglas de usuario.
  if (select auth.uid()) is null then
    return new;
  end if;

  -- F3D puede cambiar cualquier campo.
  if public.is_f3d() then
    return new;
  end if;

  -- ADMIN de tenant: no puede mover perfiles de tenant y solo puede asignar
  -- roles ADMIN/CUSTOMER dentro de su propio client_id.
  if public.is_tenant_admin() then
    if new.client_id is distinct from old.client_id then
      raise exception 'Un administrador de tienda no puede mover perfiles entre tenants';
    end if;

    if new.id_role is distinct from old.id_role then
      select r.name into v_role_name
      from public.roles r
      where r.id_role = new.id_role;

      if v_role_name is null or v_role_name not in ('ADMIN', 'CUSTOMER') then
        raise exception 'Un administrador de tienda solo puede asignar roles ADMIN o CUSTOMER';
      end if;
    end if;

    return new;
  end if;

  -- Cualquier otro usuario no puede tocar rol, tenant ni estado: solo edita
  -- sus datos personales. Se rechaza explícitamente para que el intento falle.
  if new.id_role is distinct from old.id_role
     or new.client_id is distinct from old.client_id
     or new.is_active is distinct from old.is_active then
    raise exception 'No tienes permiso para cambiar rol, tenant o estado del perfil';
  end if;

  return new;
end;
$$;

-- ============================================================
-- 2. Protección de perfiles en INSERT (evita autoelevación en el registro)
-- ============================================================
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
  -- Sin sesión (service role / SQL directo) no se aplican reglas de usuario.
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

    if v_role_name is null or v_role_name not in ('ADMIN', 'CUSTOMER') then
      raise exception 'Un administrador de tienda solo puede asignar roles ADMIN o CUSTOMER';
    end if;

    return new;
  end if;

  -- Usuarios normales: siempre CUSTOMER y activos.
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

drop trigger if exists trg_protect_profile_insert on public.profiles;
create trigger trg_protect_profile_insert
before insert on public.profiles
for each row execute function public.protect_profile_insert();

-- Las funciones de trigger no deben ser invocables desde la API.
revoke all on function public.protect_profile_insert() from public;
revoke all on function public.protect_profile_insert() from anon;
revoke all on function public.protect_profile_insert() from authenticated;

-- ============================================================
-- 3. Borrado de pagos por el ADMIN del tenant
-- ============================================================
drop policy if exists payments_delete_admin on public.payments;
create policy payments_delete_admin on public.payments
for delete to authenticated
using (
  public.is_tenant_admin()
  and client_id = public.current_client_id()
);

-- ============================================================
-- 4. Índices del dashboard
-- ============================================================
create index if not exists idx_orders_client_created
  on public.orders(client_id, created_at desc);

-- order_items(order_id) ya está cubierto por idx_order_items_order (core).
create index if not exists idx_order_items_order
  on public.order_items(order_id);

create index if not exists idx_payments_client_created
  on public.payments(client_id, created_at desc);

-- payments(user_id) ya está cubierto por idx_payments_user (core).
create index if not exists idx_payments_user
  on public.payments(user_id);

-- notifications(user_id, is_read) ya está cubierto por idx_notifications_user_read (core).
create index if not exists idx_notifications_user_read
  on public.notifications(user_id, is_read);

create index if not exists idx_documents_client_sort
  on public.documents(client_id, sort_order);

-- products(client_id, is_active) ya está cubierto por idx_products_client_active (core).
create index if not exists idx_products_client_active
  on public.products(client_id, is_active);
