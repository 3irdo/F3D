# Fraktal 3D — Modelo de datos del e-commerce 3D

**Estado:** propuesta de diseño. No aplicada a Supabase.  
**Objetivo:** reutilizar la base existente (tenants, auth, perfiles, productos, pagos, storage) y convertirla en un e-commerce B2B/B2C de impresión 3D, con F3D como administrador de plataforma.

## 1. Principios

1. **Reutilizar antes que recrear:** `clients`, `profiles`, `products`, `payments`, `documents` y `notifications` se conservan y se amplían.
2. **F3D es un rol de plataforma**, no un tenant. Ve y administra todos los tenants; no pertenece a ninguno.
3. **Cada tenant es una empresa/tienda de impresión 3D.** El aislamiento se mantiene con `client_id`.
4. **Separar los tres flujos:** suscripción B2B, pedido B2B y compra/descarga STL B2C.
5. **Una sola fuente de verdad:** migraciones SQL versionadas en `supabase/migrations/`.
6. **No romper la app actual de golpe:** las tablas renombradas tendrán vistas de compatibilidad durante la transición.

## 2. Roles

| Rol | Alcance | `client_id` | Puede |
|---|---|---|---|
| `F3D` | Plataforma | `NULL` | Ver/administrar todos los tenants, planes, suscripciones, pedidos, pagos y auditoría |
| `ADMIN` | Tenant | Obligatorio | Administrar su tienda, catálogo, pedidos, pagos y usuarios |
| `CUSTOMER` | Comprador | `NULL` o tenant si es B2B | Ver catálogo público, crear pedidos, configurar estanterías y comprar STL |

`COACH` y `MEMBER` se migran: `COACH → ADMIN` (o se archiva) y `MEMBER → CUSTOMER`. Los roles antiguos se eliminan cuando la app ya no los use.

## 3. Entidades

### 3.1 `clients` — empresas/tiendas (reutilizar)

Añadir:

```sql
alter table public.clients
  add column slug text unique,
  add column legal_name text,
  add column description text,
  add column website text,
  add column city text default 'Medellín',
  add column country text default 'Colombia',
  add column contact_email text,
  add column is_active boolean not null default true,
  add column allow_configurator boolean not null default true,
  add column updated_at timestamptz not null default now();
```

`id_client`, `name`, `logo_url`, `primary_color`, `secondary_color`, `created_at` se conservan.

### 3.2 `roles` y `profiles` (reutilizar)

`roles` pasa a contener `F3D`, `ADMIN`, `CUSTOMER`.

`profiles` añade/ajusta:

```sql
alter table public.profiles
  alter column client_id drop not null,
  add column updated_at timestamptz not null default now();
```

Regla: `F3D` debe tener `client_id IS NULL`; `ADMIN` debe tener `client_id NOT NULL`.

### 3.3 `plans` — planes B2B (nueva)

| Columna | Tipo | Notas |
|---|---|---|
| `id_plan` | uuid PK | `gen_random_uuid()` |
| `code` | text unique | `STARTER`, `PRO`, `ENTERPRISE` |
| `name` | text | Nombre comercial |
| `description` | text | |
| `price_monthly` | numeric(12,2) | COP |
| `currency` | text | `COP` |
| `max_products` | integer | Límite del plan |
| `max_monthly_orders` | integer | |
| `features` | jsonb | Features del plan |
| `is_active` | boolean | |

### 3.4 `subscriptions` — suscripción del tenant (renombrar `memberships`)

| Columna | Tipo | Notas |
|---|---|---|
| `id_subscription` | uuid PK | |
| `client_id` | uuid FK clients | |
| `plan_id` | uuid FK plans | |
| `status` | enum `subscription_status` | `TRIAL`, `ACTIVE`, `PAST_DUE`, `CANCELLED` |
| `starts_at` | date | |
| `current_period_end` | date | |
| `cancelled_at` | timestamptz | |
| `created_at` / `updated_at` | timestamptz | |

`memberships` tiene 0 filas, por lo que el renombrado es seguro.

### 3.5 `product_categories` (nueva)

`id_category`, `client_id` (nullable = categoría global), `name`, `slug`, `description`, `sort_order`, `is_active`.

### 3.6 `products` — catálogo 3D (reutilizar)

Añadir:

```sql
alter table public.products
  add column category_id uuid references public.product_categories(id_category),
  add column slug text,
  add column sku text,
  add column currency text not null default 'COP',
  add column material text,
  add column dimensions jsonb,
  add column print_time_hours numeric(6,2),
  add column stl_file_url text,
  add column is_customizable boolean not null default false,
  add column updated_at timestamptz not null default now();
```

`dimensions` propuesto: `{"width_cm":40,"height_cm":40,"depth_cm":30}`.

### 3.7 `orders` / `order_items` (renombrar `sales` / `sale_details`)

`orders`:

| Columna | Tipo |
|---|---|
| `id_order` | uuid PK |
| `client_id` | uuid FK clients |
| `customer_id` | uuid FK profiles |
| `order_number` | text unique |
| `status` | enum `order_status` |
| `subtotal` / `shipping` / `total` | numeric(12,2) |
| `currency` | text default `COP` |
| `notes` | text |
| `created_at` / `updated_at` | timestamptz |

`order_items`:

| Columna | Tipo |
|---|---|
| `id_order_item` | uuid PK |
| `order_id` | uuid FK orders |
| `product_id` | uuid FK products |
| `quantity` | integer |
| `unit_price` | numeric(12,2) |
| `customization` | jsonb |
| `subtotal` | numeric(12,2) |

La PK compuesta actual `(id_sale, id_product)` impide dos líneas del mismo producto con personalización distinta; por eso la nueva tabla usa UUID propio.

### 3.8 `shelf_configurations` — configurador B2C (nueva)

| Columna | Tipo | Notas |
|---|---|---|
| `id_configuration` | uuid PK | |
| `client_id` | uuid FK clients nullable | Tienda que fabrica |
| `user_id` | uuid FK profiles | Comprador |
| `name` | text | Nombre de la configuración |
| `width_cm` / `height_cm` / `depth_cm` | numeric | Dimensiones |
| `levels` / `columns` | integer | Módulos |
| `material` | text | PLA, PETG, etc. |
| `color` | text | |
| `modules` | jsonb | Estructura modular |
| `status` | enum `configuration_status` | `DRAFT`, `READY`, `ARCHIVED` |
| `created_at` / `updated_at` | timestamptz | |

### 3.9 `stl_files` y `stl_downloads` (nuevas)

`stl_files`: `id_stl`, `configuration_id`, `storage_path`, `file_name`, `size_bytes`, `checksum`, `version`, `created_at`.

`stl_downloads`: `id_download`, `configuration_id`, `stl_id`, `user_id`, `payment_id`, `price`, `download_count`, `last_downloaded_at`, `created_at`.

El archivo real vive en un bucket privado `stl`; la base guarda la ruta y metadatos, no el binario.

### 3.10 `payments` (reutilizar)

Añadir:

```sql
alter table public.payments
  add column currency text not null default 'COP',
  add column status text not null default 'PENDING',
  add column payment_type text not null default 'ORDER',
  add column provider text,
  add column provider_reference text,
  add column updated_at timestamptz not null default now();
```

`payment_type`: `SUBSCRIPTION`, `ORDER`, `STL_DOWNLOAD`.  
`status`: `PENDING`, `PAID`, `FAILED`, `REFUNDED`.  
`payment_method` existente (`CASH`, `TRANSFER`, `CARD`) se conserva; añadir `ONLINE` si se integra pasarela.

### 3.11 `documents` (reutilizar)

Añadir `document_type` (`INVOICE`, `CONTRACT`, `SPEC`, `OTHER`), `storage_path`, `is_public` (default false). Pasar el bucket `documents` a privado y usar URLs firmadas.

### 3.12 `notifications` (reutilizar)

Sin cambios estructurales obligatorios. Añadir `audience` (`USER`, `TENANT_ADMIN`, `F3D`) si se quieren avisos de plataforma. F3D podrá insertar notificaciones para cualquier tenant.

### 3.13 `audit_log` (nueva, recomendada)

`id_log`, `actor_id` (profiles), `client_id` nullable, `action`, `entity`, `entity_id`, `metadata jsonb`, `created_at`. Solo F3D puede leer todo; los ADMIN leen su tenant.

### 3.14 `production_jobs` (opcional, fase 2)

Para seguimiento de fabricación: `id_job`, `client_id`, `order_id`, `assigned_to`, `status`, `due_date`, `notes`. Puede reemplazar `trainings`/`user_training`, que se archivan.

## 4. Relaciones

```text
roles 1─N profiles
clients 1─N profiles
clients 1─N products
clients 1─N orders
clients 1─N subscriptions
clients 1─N documents
clients 1─N shelf_configurations
plans 1─N subscriptions
orders 1─N order_items
products 1─N order_items
profiles 1─N orders (customer)
profiles 1─N shelf_configurations
shelf_configurations 1─N stl_files
shelf_configurations 1─N stl_downloads
payments 1─N stl_downloads
profiles 1─N audit_log
```

## 5. Enums propuestos

```sql
create type order_status as enum (
  'PENDING', 'CONFIRMED', 'IN_PRODUCTION',
  'READY', 'SHIPPED', 'DELIVERED', 'CANCELLED'
);
create type subscription_status as enum ('TRIAL', 'ACTIVE', 'PAST_DUE', 'CANCELLED');
create type configuration_status as enum ('DRAFT', 'READY', 'ARCHIVED');
```

`payment_method_type` se conserva; `payment_status` y `payment_type` pueden ser enums o `text + check`.

## 6. RLS objetivo

Funciones base (security definer, `stable`, `search_path = public`):

```sql
public.is_f3d() boolean
public.current_client_id() uuid
public.is_tenant_admin() boolean
```

| Tabla | Anónimo | CUSTOMER | ADMIN del tenant | F3D |
|---|---|---|---|---|
| `clients` | SELECT activos | SELECT activos | SELECT/UPDATE su tenant | ALL |
| `profiles` | — | SELECT/UPDATE propio | SELECT/UPDATE su tenant | ALL |
| `products` | SELECT activos | SELECT activos | ALL su tenant | ALL |
| `orders` | — | SELECT/INSERT propios | SELECT/UPDATE su tenant | ALL |
| `order_items` | — | SELECT/INSERT de sus pedidos | SELECT/UPDATE de su tenant | ALL |
| `subscriptions` | — | — | SELECT su tenant | ALL |
| `plans` | SELECT activos | SELECT activos | SELECT activos | ALL |
| `payments` | — | SELECT propios | SELECT/INSERT su tenant | ALL |
| `shelf_configurations` | — | ALL propias | SELECT su tenant | ALL |
| `stl_files` | — | SELECT propios | SELECT su tenant | ALL |
| `stl_downloads` | — | SELECT/INSERT propios | SELECT su tenant | ALL |
| `documents` | — | SELECT propios | ALL su tenant | ALL |
| `notifications` | — | SELECT/UPDATE propias | SELECT/INSERT su tenant | ALL |
| `audit_log` | — | — | SELECT su tenant | ALL |

Reglas:
- Todas las políticas usan `(select auth.uid())` y funciones `stable`.
- `profiles` no debe ser visible para todo autenticado.
- Las escrituras de catálogo/pedidos/pagos requieren `ADMIN` o `F3D`.
- F3D se evalúa con `is_f3d()`; no se confía en `user_metadata`.
- Un CUSTOMER no puede cambiar `client_id`, `id_role` ni `total` de un pedido.
- Los totales se recalculan con triggers `SECURITY INVOKER` o funciones transaccionales; nunca se confía en el cliente.

## 7. Storage

| Bucket | Público | Lectura | Escritura |
|---|---|---|---|
| `products` | Sí | Pública | ADMIN del tenant en `{client_id}/` + F3D |
| `avatars` | Sí | Pública | Propietario en `{client_id}/{user_id}` + F3D |
| `documents` | No | Firmada, tenant | ADMIN del tenant + F3D |
| `stl` | No | Firmada, propietario/F3D | Servicio de generación/F3D |

Validar MIME y tamaño en políticas y en la aplicación. No confiar solo en el path.

## 8. Mapeo de la base actual

| Actual | Destino | Acción |
|---|---|---|
| `clients` | `clients` | Añadir columnas; renombrar datos |
| `roles` | `roles` | Añadir F3D/CUSTOMER; retirar COACH/MEMBER al final |
| `profiles` | `profiles` | `client_id` nullable; migrar roles; F3D para `test@gmail.com` |
| `products` | `products` | Añadir columnas; reemplazar contenido de arquería |
| `sales` | `orders` | Renombrar; añadir estado, número, moneda, updated_at |
| `sale_details` | `order_items` | Renombrar; PK UUID; añadir customization/subtotal |
| `memberships` | `subscriptions` | Renombrar (0 filas); añadir plan |
| `trainings` | `production_jobs` o archivo | Archivar/eliminar tras migrar |
| `user_training` | — | Archivar/eliminar |
| `payments` | `payments` | Añadir tipo, estado, moneda, referencia |
| `documents` | `documents` | Añadir tipo/path; bucket privado |
| `notifications` | `notifications` | Reutilizar; añadir audience si hace falta |

## 9. Migración de contenido de arquería → 3D

### 9.1 Tenants

| Actual | Nuevo nombre | Slug | Rol |
|---|---|---|---|
| Jaguares (`61018d17-…`) | **Fraktal Lab** | `fraktal-lab` | Tienda demo principal |
| Arquería CAM (`6b5a8c33-…`) | **Nodo 3D** | `nodo-3d` | Segunda tienda demo |

Colores: `#2880D8` / `#F8D808` para Fraktal Lab; `#1F6FB2` / `#F8D808` para Nodo 3D.

### 9.2 Productos (reutilizando IDs)

| ID actual | Nombre actual | Nuevo producto | Precio | Stock | Material | Dimensiones |
|---|---|---|---:|---:|---|---|
| `4dbb2b3c-…` | arco compesto | Estantería Modular Hexa | 189.000 | 12 | PETG | 40×40×30 cm |
| `40fa6c39-…` | Arco Profesional | Estantería Flotante Onda | 149.000 | 8 | PLA+ | 80×25×18 cm |
| `8c8e85db-…` | Flechas | Organizador Grid de Escritorio | 65.000 | 25 | PLA | 30×15×12 cm |
| `f3b223a2-…` | protector | Módulo Esquinero Nido | 95.000 | 10 | PETG | 35×35×35 cm |
| `4774ff91-…` | tap | Set de Soportes Cubo | 45.000 | 30 | PLA | 12×12×12 cm |

Categorías: Estanterías, Organizadores, Decoración, Accesorios.  
Las imágenes actuales son de arquería: se deben borrar/reemplazar, no reutilizar.

### 9.3 Usuarios

| Usuario | Destino |
|---|---|
| `test@gmail.com` | **F3D**, `client_id = NULL` |
| `coach@gmail.com` | **ADMIN** de Fraktal Lab |
| `clientbuser@gmail.com` | **ADMIN** de Nodo 3D |
| `club2@gmail.com` | **CUSTOMER** |
| `sgv@gmail.com`, `user1@gmail.com` | Sin perfil; decidir si se crean como CUSTOMER o se eliminan |

### 9.4 Pedidos, suscripciones y pagos demo

- `Fraktal Lab`: plan PRO activo; 2 pedidos demo (uno en producción, uno entregado).
- `Nodo 3D`: plan STARTER en trial; 1 pedido pendiente.
- Pagos demo: suscripción, pedido y descarga STL.
- Configuraciones STL demo: una estantería de 3 niveles para `club2@gmail.com`, con archivo pendiente de generar.

## 10. Fases de implementación

1. **Fase 0 — Snapshot y línea base**
   - Guardar este snapshot y el esquema actual.
   - Crear `supabase/migrations/00000000000000_baseline.sql` reproducible desde el esquema real.
   - Crear una rama/backup de Supabase antes de DDL.

2. **Fase 1 — Fundación no destructiva**
   - Añadir rol F3D, planes, categorías, columnas nuevas, tablas STL y auditoría.
   - No renombrar todavía `sales`/`memberships`.
   - Añadir funciones `is_f3d`, `current_client_id`, `is_tenant_admin`.

3. **Fase 2 — Migración de datos**
   - Actualizar tenants, perfiles y productos.
   - Archivar/limpiar ventas, pagos y archivos de arquería.
   - Crear pedidos/suscripciones/configuraciones demo.
   - Mantener una tabla/esquema `legacy_archery` o un backup lógico.

4. **Fase 3 — RLS y storage**
   - Reemplazar políticas antiguas por la matriz objetivo.
   - Pasar `documents` a privado; crear bucket `stl`.
   - Añadir triggers de `updated_at`, totales y stock con `search_path` fijo.

5. **Fase 4 — Adaptación frontend**
   - `AuthContext`: F3D sin `client_id`; rutas de plataforma.
   - `src/lib/api/*`: nuevas tablas y contratos.
   - Panel F3D: tenants, planes, suscripciones, pedidos globales.
   - Panel ADMIN: catálogo, pedidos, configuración de tienda.
   - B2C: configurador, checkout STL y descarga firmada.

6. **Fase 5 — Retirada del dominio antiguo**
   - Eliminar `trainings`, `user_training`, roles COACH/MEMBER y tablas/vistas antiguas.
   - Actualizar `AGENTS.md` y `context.md`.

## 11. Decisiones pendientes de confirmar

1. ¿`test@gmail.com` será el F3D definitivo o se creará un usuario nuevo `f3d@fraktal3d.co`?
2. ¿Los datos de arquería se **archivan** (recomendado) o se eliminan definitivamente?
3. ¿Los dos tenants se renombran a Fraktal Lab / Nodo 3D o se crean tiendas nuevas?
4. ¿La pasarela de pago será Stripe, Mercado Pago u otra? El modelo deja `provider` y `provider_reference`.
5. ¿La generación STL será server-side (Edge Function/worker) o client-side? El modelo solo guarda archivos y metadatos.
6. ¿El configurador B2C exigirá login para guardar y pagar? Se recomienda sí; para invitados se puede añadir `session_token` después.

## 12. Criterios de aceptación del modelo

- Un usuario F3D puede listar y administrar todos los tenants sin pertenecer a ninguno.
- Un ADMIN solo ve su tenant; un CUSTOMER solo ve sus pedidos/configuraciones.
- El catálogo público solo muestra productos activos.
- Un pedido no puede modificarse saltándose RLS ni confiar en totales del cliente.
- Un STL se descarga con URL firmada y solo el comprador/F3D puede hacerlo.
- Cada cambio de esquema queda en una migración reproducible.
- Los datos de arquería no aparecen en la tienda ni en la landing.
