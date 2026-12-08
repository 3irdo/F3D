-- Fraktal 3D — endurecimiento del guard de perfiles
-- Corrige protect_profile_fields para que un usuario normal que intenta cambiar
-- id_role/client_id/is_active reciba un error explícito del trigger (en lugar de
-- que el cambio se descarte silenciosamente).
-- Estado final equivalente a 20261208090000_fraktal3d_dashboard_complete.sql.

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

      if v_role_name is null or v_role_name not in ('ADMIN', 'CUSTOMER') then
        raise exception 'Un administrador de tienda solo puede asignar roles ADMIN o CUSTOMER';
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
