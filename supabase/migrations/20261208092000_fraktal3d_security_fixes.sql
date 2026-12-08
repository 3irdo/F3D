-- Fraktal 3D — correcciones de seguridad QA del dashboard
-- H1: pedidos solo por RPC place_order.
-- H2/M6: altas de pagos restringidas al tenant/rol correcto.
-- M2: alta automática de perfiles desde auth.users (sin INSERT del cliente).
-- L4: políticas de documentos coherentes entre tabla y storage.

-- ============================================================
-- a) Pedidos: sin INSERT directo (solo place_order, SECURITY DEFINER)
-- ============================================================
drop policy if exists orders_insert on public.orders;
drop policy if exists order_items_insert on public.order_items;

-- ============================================================
-- b) Documentos: tabla accesible solo dentro del tenant
-- ============================================================
drop policy if exists documents_access on public.documents;
create policy documents_access on public.documents
for all to authenticated
using (
  public.is_f3d()
  or (
    client_id = public.current_client_id()
    and (user_id = (select auth.uid()) or public.is_tenant_admin())
  )
)
with check (
  public.is_f3d()
  or (
    client_id = public.current_client_id()
    and (user_id = (select auth.uid()) or public.is_tenant_admin())
  )
);

-- ============================================================
-- c) Documentos: storage exige carpeta del tenant a no-F3D
-- ============================================================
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
      )
    )
  )
);

-- ============================================================
-- d) Pagos: INSERT solo F3D, ADMIN del tenant o CUSTOMER propio PENDING
-- ============================================================
drop policy if exists payments_insert on public.payments;
create policy payments_insert on public.payments
for insert to authenticated
with check (
  public.is_f3d()
  or (
    public.is_tenant_admin()
    and client_id = public.current_client_id()
    and exists (
      select 1
      from public.profiles p
      where p.id = payments.user_id
        and p.client_id = public.current_client_id()
    )
  )
  or (
    user_id = (select auth.uid())
    and status = 'PENDING'
    and client_id = public.current_client_id()
  )
);

-- ============================================================
-- e) Alta automática de perfiles desde auth.users (M2)
-- ============================================================
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  v_client_id uuid;
  v_full_name text;
  v_first_name text;
  v_last_name text;
  v_phone text;
  v_customer_role uuid;
begin
  -- client_id: debe ser un UUID válido de un tenant activo; si no, null.
  begin
    v_client_id := nullif(trim(v_meta->>'client_id'), '')::uuid;
  exception when others then
    v_client_id := null;
  end;

  if v_client_id is not null then
    if not exists (
      select 1
      from public.clients c
      where c.id_client = v_client_id
        and c.is_active
    ) then
      v_client_id := null;
    end if;
  end if;

  v_full_name := nullif(trim(coalesce(v_meta->>'full_name', '')), '');
  v_first_name := nullif(trim(coalesce(v_meta->>'first_name', '')), '');
  v_last_name := nullif(trim(coalesce(v_meta->>'last_name', '')), '');
  v_phone := nullif(trim(coalesce(v_meta->>'phone', '')), '');

  if v_first_name is null and v_full_name is not null then
    v_first_name := split_part(v_full_name, ' ', 1);
    if v_last_name is null then
      v_last_name := nullif(
        trim(substr(v_full_name, length(split_part(v_full_name, ' ', 1)) + 1)),
        ''
      );
    end if;
  end if;

  v_first_name := coalesce(v_first_name, 'Usuario');

  select r.id_role
  into v_customer_role
  from public.roles r
  where r.name = 'CUSTOMER';

  if v_customer_role is null then
    raise exception 'El rol CUSTOMER no existe';
  end if;

  insert into public.profiles
    (id, client_id, id_role, first_name, last_name, phone, email, is_active)
  values
    (new.id, v_client_id, v_customer_role, v_first_name, v_last_name, v_phone, new.email, true)
  on conflict (id) do nothing;

  if v_client_id is not null then
    insert into public.notifications
      (client_id, user_id, title, message, type, audience, link)
    select
      v_client_id,
      p.id,
      'Nuevo usuario registrado',
      'Se registró ' || v_first_name
        || coalesce(' ' || v_last_name, '')
        || ' en la plataforma.',
      'info',
      'TENANT_ADMIN',
      '/admin'
    from public.profiles p
    join public.roles r on r.id_role = p.id_role
    where p.client_id = v_client_id
      and coalesce(p.is_active, true)
      and r.name = 'ADMIN';
  end if;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- La función de trigger no debe ser invocable desde la API.
revoke all on function public.handle_new_user() from public;
revoke all on function public.handle_new_user() from anon;
revoke all on function public.handle_new_user() from authenticated;
