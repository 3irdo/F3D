-- Endurecimiento de permisos de funciones
-- Los helpers de RLS solo deben ejecutarse desde sesiones autenticadas.
-- Las funciones de trigger no deben ser invocables por la API.

revoke all on function public.is_f3d() from anon;
revoke all on function public.current_client_id() from anon;
revoke all on function public.is_tenant_admin() from anon;
revoke all on function public.can_access_order(uuid) from anon;
revoke all on function public.can_manage_order(uuid) from anon;
revoke all on function public.can_access_configuration(uuid) from anon;
revoke all on function public.can_manage_configuration(uuid) from anon;

revoke all on function public.protect_profile_fields() from public;
revoke all on function public.protect_profile_fields() from anon;
revoke all on function public.protect_profile_fields() from authenticated;

revoke all on function public.recalculate_order_totals() from public;
revoke all on function public.recalculate_order_totals() from anon;
revoke all on function public.recalculate_order_totals() from authenticated;
