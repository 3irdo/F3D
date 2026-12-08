-- Fraktal 3D — fix: MANAGER necesita leer empresas activas para el selector
-- multitenant de la tienda. La gestión (crear/editar/desactivar) sigue
-- restringida a F3D y la edición al ADMIN de su propio tenant.
--
-- La policy restrictiva `clients_hide_manager` bloqueaba todas las filas de
-- `clients` para MANAGER, incluido el selector "Todas las empresas".

drop policy if exists clients_hide_manager on public.clients;
