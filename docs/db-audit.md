# Auditoría de la base de datos actual

**Proyecto:** `wtrocjejoafomvgntghz`  
**Fecha:** 2026-12-07  
**Método:** Supabase MCP (`list_tables`, `execute_sql`, `get_issues`, `get_advisors`). Solo lectura; no se modificó nada.

## 1. Inventario real

| Tabla | Filas | Propósito actual |
|---|---:|---|
| `clients` | 2 | Tenants: Jaguares, Arquería CAM |
| `roles` | 3 | ADMIN, COACH, MEMBER |
| `profiles` | 4 | Usuarios vinculados a `auth.users` |
| `products` | 5 | Productos de arquería |
| `sales` | 14 | Cabeceras de venta |
| `sale_details` | 6 | Líneas de venta |
| `payments` | 1 | Pago de membresía |
| `memberships` | 0 | Membresías de gimnasio |
| `trainings` | 2 | Entrenamientos |
| `user_training` | 0 | Inscripciones a entrenamientos |
| `documents` | 2 | Documentos por tenant |
| `notifications` | 0 | Notificaciones |

También existen 6 usuarios en `auth.users`; dos (`sgv@gmail.com`, `user1@gmail.com`) no tienen fila en `profiles`.

## 2. Datos heredados relevantes

- `test@gmail.com` es ADMIN de **Jaguares** y es el usuario que se usará como **F3D** (pendiente de confirmar).
- `clientbuser@gmail.com` es ADMIN de **Arquería CAM**.
- `coach@gmail.com` y `club2@gmail.com` son MEMBER de **Jaguares**.
- Los 5 productos son de arquería: arco, flechas, protector, tap, etc.
- Las 14 ventas están mayormente sin líneas (`sale_details` solo tiene 6 filas); no son un historial comercial fiable.
- Hay 3 buckets: `products`, `documents`, `avatars`; los archivos también son de arquería/gimnasio.

## 3. Hallazgos de seguridad y RLS

### Críticos / altos

1. **No existe rol F3D.** Ninguna política permite a un administrador de plataforma ver o administrar todos los tenants.
2. **`profiles` es visible para todo usuario autenticado.**
   - Política `Users can view profiles` con `USING (true)`.
   - Cualquier usuario autenticado puede listar perfiles de otros tenants.
3. **Escrituras sin control de rol.**
   - `products`, `sales`, `payments`, `documents`, `trainings` permiten INSERT/UPDATE/DELETE a cualquier usuario autenticado del tenant, no solo a ADMIN/F3D.
   - `profiles` permite que un usuario actualice perfiles de su tenant; no hay protección contra escalada de rol.
4. **`sale_details` y `user_training` tienen RLS activo sin políticas.** Se accede a ellas solo mediante joins, pero no hay control explícito.
5. **Storage demasiado permisivo.**
   - `documents` es público (`public=true`) y las políticas permiten a cualquier autenticado subir/borrar.
   - `products` y `avatars` permiten escritura a cualquier autenticado, sin validar tenant en todas las operaciones.
6. **Funciones con `search_path` mutable.**
   - `reduce_stock`, `update_sale_total`, `update_updated_at_column`.
7. **No hay triggers que usen esas funciones.**
   - `reduce_stock` y `update_sale_total` existen, pero `information_schema.triggers` no muestra ninguno.
8. **Protección de contraseñas filtradas desactivada** (aviso de Supabase Auth).

### Rendimiento

- 34 políticas RLS re-evalúan `auth.*()` por fila; usar `(select auth.uid())` y funciones `stable`.
- 12 foreign keys sin índice.
- Políticas permisivas duplicadas en `profiles`, `sales`, `trainings`.
- Índices `idx_sales_client`, `idx_trainings_client`, `idx_payments_client` sin uso.
- Faltan índices para `orders`/`products` por tenant y estado, y para notificaciones no leídas.

## 4. Deuda de migraciones

- `list_migrations` devuelve **vacío**: Supabase no tiene historial de migraciones.
- Las migraciones locales están en `src/supabase/migrations/`, no en `supabase/migrations/`.
- La migración inicial local (`20251003031521_create_initial_schema.sql`) describe un esquema de gimnasio (`users`, `orders`, etc.) que **no coincide** con el esquema real (`clients`, `profiles`, `sales`, etc.).
- El esquema real se creó/modificó fuera de migraciones. Hay que crear una **línea base reproducible** antes de seguir.

## 5. Conclusión

La base actual sirve como **punto de partida estructural** (tenants, auth, perfiles, productos, ventas, pagos, storage), pero no como modelo de e-commerce 3D. La migración debe:

1. Añadir F3D y separar roles de plataforma/tenant/cliente.
2. Endurecer RLS y storage.
3. Reutilizar `clients`, `profiles`, `products`, `payments`, `documents`, `notifications`.
4. Transformar `sales`/`sale_details` en pedidos, y `memberships` en suscripciones.
5. Añadir el dominio B2C de configuración y archivos STL.
6. Archivar y sustituir los datos de arquería por datos de impresión 3D.
