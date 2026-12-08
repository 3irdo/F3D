# Plan: completar base de datos y dashboard (F3DB)

> Estado: completado (2026-12-08). Objetivo: que todas las secciones y botones del dashboard funcionen contra Supabase F3DB, sin datos rotos ni pantallas en carga infinita.
>
> Resultado: Fase 1 (migraciones `dashboard_complete`, `profile_guard_raise`, `place_order`, `security_fixes` + seed demo) y Fase 2 (dashboard, `/orders`, pagos, documentos, perfil, admin con inventario/usuarios/empresas, tienda y navegación) aplicadas. Revisión QA y correcciones posteriores: RLS de pedidos/documentos/pagos, alta por trigger, reposición de stock, cuentas inactivas, catálogo por tenant y borrados seguros. Validación: `pnpm build` (10 páginas) + Playwright con los 5 usuarios + pruebas REST de aislamiento. Sin test runner/lint/typecheck.

## Contexto de datos (ya aplicado en F3DB)

17 tablas. Catálogo: 2 tenants (`Fraktal Lab`, `Nodo 3D`), 5 categorías, 5 productos, 3 planes, 2 suscripciones.
Usuarios demo creados (auth + identidad email, confirmados):

| Email | Rol | Tenant |
|---|---|---|
| `f3d@gmail.com` | F3D | null |
| `admin.fraktal@fraktal3d.co` | ADMIN | Fraktal Lab |
| `cliente.fraktal@fraktal3d.co` | CUSTOMER | Fraktal Lab |
| `admin.nodo@fraktal3d.co` | ADMIN | Nodo 3D |
| `cliente.nodo@fraktal3d.co` | CUSTOMER | Nodo 3D |

Los perfiles en `public.profiles` se cargan en el seed (fase 1).

## Fase 1 — Base de datos y API (supabase-dev)

### 1.1 Migración `supabase/migrations/<ts>_fraktal3d_dashboard_complete.sql`

1. **Reemplazar `public.protect_profile_fields()`** (trigger BEFORE UPDATE en `profiles`):
   - `is_f3d()`: permite todo.
   - `is_tenant_admin()`: permite cambiar `id_role` solo a roles `ADMIN`/`CUSTOMER` (nunca `F3D`) y solo dentro del mismo `client_id`; permite `is_active`.
   - Cualquier otro usuario: conserva `OLD.id_role`, `OLD.client_id`, `OLD.is_active`; solo puede editar datos personales.
2. **Nuevo trigger BEFORE INSERT en `profiles`** (`trg_protect_profile_insert`):
   - Si no es `is_f3d()` ni `is_tenant_admin()`: forzar `id_role = (select id_role from roles where name='CUSTOMER')` e `is_active = true`.
   - Evita autoelevación a F3D en el registro público.
3. **Política `payments_delete_admin`**: `DELETE` para `authenticated` con `is_tenant_admin() AND client_id = current_client_id()`.
4. Índices (si no existen): `orders(client_id, created_at desc)`, `order_items(order_id)`, `payments(client_id, created_at desc)`, `payments(user_id)`, `notifications(user_id, is_read)`, `documents(client_id, sort_order)`, `products(client_id, is_active)`.
5. No cambiar columnas ni enums existentes. No borrar datos.

### 1.2 Seed `supabase/seed/20261208_demo_data.sql` (aplicar con `execute_sql`)

- `profiles` para los 4 usuarios demo (roles ADMIN/CUSTOMER, `client_id` correcto). No tocar `f3d@gmail.com`.
- 2 productos nuevos para Nodo 3D (`Jarrón Facetado` 89000, stock 15; `Lámpara Capas` 129000, stock 6), categoría `Decoración` de Nodo 3D, `image_url` con SVG placeholder de `/products/` si aplica.
- 4 pedidos demo (`orders` + `order_items`), estados variados (CONFIRMED, DELIVERED, PENDING, IN_PRODUCTION), clientes demo como `customer_id`. Los triggers `set_order_item_subtotal` y `recalculate_order_totals` calculan totales: no insertar `subtotal`/`total` a mano salvo 0.
- 4 pagos demo `PAID` (`ORDER` y `SUBSCRIPTION`), `user_id` válido, `client_id` del tenant.
- 4 documentos demo (2 por tenant) con `storage_path` NULL y `file_url` NULL, `document_type` válido.
- 5 notificaciones demo (admins de tenant, clientes, y 1 para F3D con `client_id = NULL`).
- Idempotente: `on conflict do nothing` o `where not exists`.

### 1.3 API (`src/lib/api/`)

**Eliminar:** `sales.ts`, `memberships.ts`, `trainings.ts`.

**`orders.ts` (nuevo)**
```ts
export type OrderStatus = 'PENDING'|'CONFIRMED'|'IN_PRODUCTION'|'READY'|'SHIPPED'|'DELIVERED'|'CANCELLED'
export interface OrderItemInput { product_id: string; quantity: number; unit_price: number; customization?: Json }
export async function getOrders(clientId?: string | null)      // join customer + items; sin filtro si null
export async function getOrderById(id: string, clientId?: string | null)
export async function createOrder(input: { client_id: string; customer_id: string; items: OrderItemInput[]; shipping?: number; notes?: string })
export async function updateOrderStatus(id: string, status: OrderStatus, clientId?: string | null)
export async function deleteOrder(id: string, clientId?: string | null)
```
`createOrder`: insertar `orders` (subtotal/total 0, shipping), luego `order_items`; los triggers recalculan totales. Después descontar stock por producto (leer stock, validar, update). Notificar a ADMIN del tenant (`notifyRole`) con link `/orders`. Devolver el pedido con `id_order`, `order_number`, `total`.

**`subscriptions.ts` (nuevo)**
```ts
export async function getSubscriptions(clientId?: string | null)   // join plans + clients
export async function getSubscriptionByClient(clientId: string)
export async function updateSubscription(id: string, updates: { plan_id?: string; status?: 'TRIAL'|'ACTIVE'|'PAST_DUE'|'CANCELLED'; current_period_end?: string }, clientId?: string | null)
```

**`payments.ts` (corregir)**
- `id_user` → `user_id` en todas las queries.
- `getPayments(clientId?: string | null)`, `getPaymentsByUserId(userId, clientId?: string | null)` con join `profiles!payments_user_id_fkey(first_name,last_name,email)`.
- `createPayment(record, clientId?)` acepta `status`, `payment_type`, `payment_method`; `clientId` nullable.
- `updatePayment`, `deletePayment` con `clientId?`.

**`clients.ts`**
```ts
export async function getClients(options?: { includeInactive?: boolean })
export async function getClientById(id: string)
export async function createClient(record: { name: string; slug: string; legal_name?: string; description?: string; contact_email?: string; city?: string; country?: string; primary_color?: string; secondary_color?: string; website?: string; allow_configurator?: boolean })
export async function updateClient(id: string, updates: Partial<...>)
```
`getClients()` conserva la firma actual para no romper `RegisterForm`/`ProductGrid` (devuelve activos). Para F3D usar `includeInactive: true`.

**`profiles.ts`**
- `getProfiles(clientId?: string | null)` sin filtro si null.
- `updateProfile(id, updates, clientId?: string | null)`: omitir `.eq('client_id')` si null.
- `deleteProfile(id, clientId?: string | null)`.
- `uploadProfileImage(file, userId, clientId?: string | null)`: carpeta `${clientId ?? 'f3d'}`.

**`documents.ts`**
- `clientId?: string | null` en get/update/delete/reorder (sin filtro si null).
- `uploadDocumentFile` devuelve `storage_path` (sin URL pública) y valida carpeta `${clientId}`.
- `getDocuments` añade `signed_url` usando `createSignedUrls(paths, 3600)` (bucket privado). Devolver `signed_url: string | null`.
- `createDocument`/`updateDocument` aceptan `document_type`, `is_public`.
- `deleteDocument` usa `storage_path`.

**`notifications.ts`**
- `clientId: string | null` en get/unread/mark/delete; si null, filtrar solo `user_id` (F3D).
- `notifyRole` igual.

**`products.ts`**
- `getProducts(clientId?: string | null)` (ya existe).
- `createProduct`/`updateProduct` aceptan `category_id`, `material`, `is_customizable`.
- `clientId` obligatorio solo para crear/editar; F3D debe pasar el tenant seleccionado.

**`categories.ts` (nuevo)**
```ts
export async function getCategories(clientId?: string | null)
export async function createCategory(record: { name: string; slug: string; description?: string }, clientId: string)
export async function updateCategory(id: string, updates: any, clientId: string)
export async function deleteCategory(id: string, clientId: string)
```

**`platform.ts`**
```ts
export async function getPlatformCounts() // { clients, users, products, orders, pendingOrders, revenuePaid }
export async function getRecentOrders(limit = 5) // global, join cliente + customer
```

**`users.ts`**: `clientId?: string | null`; o eliminar y usar `profiles.ts` (actualizar `DashboardStats`).

**Tipos**: regenerar desde F3DB y dejar `src/lib/supabase.ts` importando tipos actuales (sin `any` nuevos). Mantener el patrón `console.error(error); throw error`.

## Fase 2 — Frontend (frontend-dev)

Archivos nuevos:
- `src/hooks/useTenantScope.ts`: si F3D, carga `getClients({includeInactive:false})`, guarda selección en `localStorage`, devuelve `{ isF3D, clientId, clients, setClientId }`; si no, `clientId = profile.client_id`.
- `src/components/admin/TenantSelect.tsx`: selector visible solo para F3D.
- `src/lib/labels.ts`: etiquetas ES de `ORDER_STATUS`, `PAYMENT_METHOD`, `PAYMENT_STATUS`, `DOCUMENT_TYPE`, `SUBSCRIPTION_STATUS`.
- `src/components/orders/OrdersManager.tsx` + `src/apps/OrdersApp.tsx` + `src/pages/orders.astro`.

Secciones:
1. **Dashboard** (`DashboardStats`, `RecentActivity`, `QuickActions`): F3D usa `getPlatformCounts` + `getRecentOrders`; tenant usa usuarios, pedidos del mes, stock crítico, productos. Accesos rápidos como `<a>` a Tienda, Pedidos, Pagos, Admin, Perfil. Sin spinners infinitos.
2. **Pedidos** (`/orders`): lista con estado, cliente, total, fecha; cambio de estado (`updateOrderStatus`); eliminar solo F3D; selector de tenant para F3D; estado vacío.
3. **Pagos**: corregir `user_id`; F3D/ADMIN listan y registran; CUSTOMER ve solo los suyos; selector de tenant; eliminar para F3D/ADMIN; sin textos de gimnasio.
4. **Documentos**: F3D selector de tenant; descarga con `signed_url`; subida, edición de título, borrado y reorden; `document_type` seleccionable. Sin spinner infinito para F3D.
5. **Perfil**: funciona con `client_id` null (F3D); avatar en carpeta `f3d`; nombre/teléfono; cambio de contraseña.
6. **Admin**:
   - `InventoryManagement`: selector de tenant F3D; categorías del tenant; crear/editar/eliminar con imagen; F3D sin tenant bloquea creación con aviso.
   - `UserManagement`: selector de tenant F3D; roles desde `roles`; cambiar rol ADMIN/CUSTOMER y estado; eliminar usuario; sin `memberships`. Mostrar suscripción del tenant (`getSubscriptionByClient`) y pedidos recientes.
   - `TenantManagement` (solo F3D): lista `clients`, crear/editar nombre, contacto, colores, `is_active`, `allow_configurator`; muestra plan/suscripción.
7. **Tienda**: `CartDrawer` usa `createOrder`; si no hay sesión, muestra aviso con enlace a `/login` en lugar de no hacer nada; tras comprar, limpia carrito y enlaza a `/orders`.
8. **Navegación**: `Sidebar` añade Pedidos; etiquetas ES; `UserMenu` sin "Trainings/Membership", con Pedidos/Pagos/Perfil/Admin; ambos sin enlaces muertos. Eliminar `training.astro`, `TrainingApp.tsx`, `TrainingCalendar.tsx`.
9. **Notificaciones**: funcionan con `client_id` null (F3D).

## Criterios de aceptación

- `pnpm build` pasa.
- Login con los 5 usuarios demo; ninguna sección queda en "Cargando..." permanente.
- F3D ve y cambia de tenant en Admin/Pagos/Documentos/Pedidos.
- ADMIN de tenant ve solo su tenant; CUSTOMER solo sus pagos/pedidos/documentos.
- CRUD de producto, pago, documento, usuario y tenant funciona (crear → ver → borrar).
- Checkout crea `orders` + `order_items`, descuenta stock y aparece en `/orders`.
- Un CUSTOMER no puede cambiarse el rol (validar por SQL/API).
- Sin claves `service_role` en el repo ni en el bundle.
