# Fraktal 3D — Contexto de desarrollo

> Documento compacto para continuidad entre sesiones. Léelo antes de planificar.
> `PROJECT_CONTEXT.md` describe el proyecto anterior (Clubest / arquería): su información de Supabase y RLS sigue siendo útil hasta que se migre el dominio, pero **no** es la fuente de verdad del producto actual.

## Objetivo

Fraktal 3D será una plataforma web con dos modelos:

- **B2B:** e-commerce SaaS para empresas de impresión 3D que venden mobiliario impreso en 3D. Catálogo, pedidos, personalización y seguimiento.
- **B2C:** configurador de estanterías modulares que genera un archivo STL listo para imprimir.

Fraktal 3D **no fabrica ni vende mobiliario directamente** y **no cobra comisiones**. Ingresos: suscripción B2B y pago por descarga STL B2C. Mercado inicial: Medellín, Antioquia. DPP, AR/WebXR y pasaporte digital quedan fuera del PMV.

## Stack y comandos

- Astro 5.18 (output estático), React 19.2, TypeScript 5.9 (`strict`), TailwindCSS 3.4, Supabase JS 2.106, pnpm.
- `pnpm install` — dependencias.
- `pnpm start` — servidor de desarrollo.
- `pnpm build` — build estático. Es la validación disponible.
- No hay test runner, lint ni typecheck. No afirmar que hay tests ejecutados.

## Estructura relevante

- `src/pages/*.astro`: rutas Astro.
- `src/apps/*.tsx`: entrypoints React por feature.
- `src/components/`: UI por dominio; `ui/` contiene primitivas.
- `src/context/`: `AuthContext` y `CartContext`.
- `src/lib/supabase.ts`, `src/lib/api/*.ts`, `src/lib/database.types.ts`.
- `src/supabase/migrations/`: migraciones heredadas (no reproducen el esquema real).
- `docs/db-audit.md`: auditoría de la base actual.
- `docs/ecommerce-3d-data-model.md`: modelo objetivo y plan de migración.
- `docs/db/current-snapshot.json`: snapshot de referencia de la base.
- `db/mysql/F3D_schema.sql`: esquema local MySQL 8.0 para el schema `F3D` (espejo de desarrollo, no backend de la app).
- `src/styles/global.css`, `src/styles/tokens.ts`, `tailwind.config.mjs`: sistema visual.
- `public/brand/fraktal-icon.png`: icono transparente extraído de `f3dLogo.svg`.
- `public/favicon.png`.

## Identidad visual aplicada

- Azul principal: `#2880D8` (`primary`).
- Azul profundo: `#0A2540` (`primary-dark`).
- Amarillo: `#F8D808` (`accent-yellow` / `secondary`).
- Oro para texto sobre blanco: `#B8860B` (`accent-gold`).
- Fondo: `#F5F8FC`; texto: `#10243E`; secundario: `#5B6B7C`.
- Componente reutilizable: `src/components/ui/BrandLogo.tsx`.
- El logo original `f3dLogo.svg` es un SVG con PNG embebido; se extrajo y recortó el icono. No usar el SVG completo en web por peso.

## Estado actual (2026-12-07)

- Proyecto montado con `pnpm install`; `.env` local con las variables `PUBLIC_*` documentadas. Build correcto.
- Branding aplicado en landing, navbar, login/register, sidebar, footer y tienda.
- Landing nueva: propuesta B2B/B2C, icono de marca, catálogo por categorías (estanterías, organizadores, decoración).
- La tienda sigue siendo dinámica contra Supabase.
- Catálogo 3D en F3DB con datos demo y datos reales del usuario (tenants `Fraktal Lab`, `Nodo 3D` y `FRK`), además de pedidos, pagos, documentos y notificaciones.
- Módulos de gimnasio eliminados del frontend (entrenamientos/membresías); `sales`/`sale_details` se sustituyeron por `orders`/`order_items`.
- Email de contacto provisional: `contacto@fraktal3d.co`.

## Base de datos actual (auditada 2026-12-07)

- Proyecto Supabase: `wtrocjejoafomvgntghz` (MCP en modo lectura). No se modificó.
- Tenants: **Jaguares** y **Arquería CAM**. 4 perfiles, 5 productos de arquería, 14 ventas, 1 pago, 2 entrenamientos, 2 documentos.
- Roles: ADMIN, COACH, MEMBER. **No existe F3D.**
- `test@gmail.com` es ADMIN de Jaguares; `clientbuser@gmail.com` es ADMIN de Arquería CAM.
- RLS con problemas: `profiles` visible para todo autenticado; escrituras sin control de rol; `sale_details`/`user_training` sin políticas; storage demasiado permisivo; funciones sin `search_path` fijo.
- `list_migrations` está vacío y las migraciones locales no reproducen el esquema real.
- El detalle está en `docs/db-audit.md`; el modelo objetivo, en `docs/ecommerce-3d-data-model.md`.

## Decisiones

- Mantener Astro 5 + React 19 + Supabase; no introducir Next.js.
- Las islas React usan `client:load`; el SEO/landing se renderiza con Astro.
- Rutas internas siempre con `withBase()`; no hardcodear base.
- Aislamiento multi-tenant: toda consulta de datos de tenant debe filtrar por `client_id`.
- Estilo de API: un archivo CRUD explícito por tabla, `console.error(error)` y `throw error`.
- La landing usa un escaparate estático de categorías para no exponer productos heredados; la tienda seguirá dinámica hasta cargar el catálogo 3D.
- F3D será un rol de plataforma (`client_id = NULL`), no un tenant.
- Reutilizar `clients`, `profiles`, `products`, `payments`, `documents` y `notifications`; transformar `sales`/`sale_details` en pedidos y `memberships` en suscripciones.
- Antes de tocar Supabase: snapshot, línea base de migraciones y confirmación de las decisiones pendientes.

## Próximos pasos

1. Confirmar las decisiones del modelo: F3D definitivo, archivar vs. borrar arquería, nombres de tenants, pasarela de pago y generación STL.
2. Crear la línea base reproducible en `supabase/migrations/`.
3. Aplicar la migración de fundación (F3D, planes, categorías, tablas STL, auditoría).
4. Migrar datos de arquería a 3D y endurecer RLS/storage.
5. Adaptar frontend y API al nuevo modelo.
6. Implementar el configurador B2C y la generación/descarga de STL.
7. Añadir Playwright/Vitest antes de desarrollar flujos críticos.
8. Definir dominio de despliegue; `astro.config.mjs` ya no contiene la URL antigua de Clubest.

## Repositorio y despliegue

- `.gitignore` endurecido: ignora `.env`, `node_modules`, `dist`, `.astro`, `.vercel`, `supabase/.temp`, backups `.zip`, hojas `.xlsm` con datos personales, dump antiguo, documentación generada y bases locales.
- `.env.example` documenta las variables necesarias sin secretos.
- Hosting previsto: **Vercel** (Astro estático). Configurar `PUBLIC_SUPABASE_URL` y `PUBLIC_SUPABASE_ANON_KEY` en Vercel, nunca en el repo.
- Base de datos prevista: **Supabase/Postgres**. Pendiente crear línea base de migraciones en `supabase/migrations/` y aplicar el modelo 3D.
- Proyecto Supabase de desarrollo: **F3DB** (`smzexmtukiagkvduyigt`, `us-east-1`). No se usa Clubest.
- El MCP de OpenCode apunta a F3DB, pero requiere completar `/supabase` (OAuth) en la TUI. La credencial MCP vieja de Clubest se eliminó de `mcp-auth.json`.
- `supabase/.temp` se eliminó para no usar Clubest. `.env.local` usa la URL de F3DB y su publishable key; `/auth/v1/health` responde 200 y el schema está vacío.
- `.env` se renombró a `.env.clubest` (ignorado). El entorno activo es `.env.local`, con placeholders del proyecto nuevo; la app ya no apunta a Clubest.
- Checklist de conexión: `docs/deployment-vercel-supabase.md`.
- Autor de los commits: cuenta GitHub `3irdo` `<sgvmoe@gmail.com>`. No usar correos de agente: Vercel rechaza autores no vinculados a GitHub.

## Supabase F3DB — aplicado (2026-12-08)

- Proyecto: `smzexmtukiagkvduyigt` (F3DB), región `us-east-1`.
- Migraciones aplicadas: `fraktal3d_core`, `fraktal3d_rls`, `fraktal3d_seed`, `fraktal3d_security_hardening`, `fraktal3d_product_images`, `fraktal3d_dashboard_complete`, `fraktal3d_profile_guard_raise`, `fraktal3d_place_order`, `fraktal3d_security_fixes`, `fraktal3d_manager_role`, `fraktal3d_fix_manager_clients`, `fraktal3d_guest_checkout`, `fraktal3d_customer_model_tracking`.
- 17 tablas: roles, clients, profiles, plans, subscriptions, product_categories, products, orders, order_items, payments, documents, notifications, shelf_configurations, stl_files, stl_downloads, production_jobs, audit_log.
- Datos: 2 clientes (Fraktal Lab, Nodo 3D), 5 perfiles, 7 productos, 5 categorías, 3 planes, 2 suscripciones, 4 pedidos + 6 ítems, 4 pagos, 4 documentos, 5 notificaciones.
- RLS activo; anon solo lee clients activos, products activos, roles y planes activos. `profiles` no es visible para anon ni para otros tenants.
- 4 buckets: products (público), avatars (público), documents (privado, URLs firmadas 1 h), stl (privado).
- Usuarios: el F3D real es `sgvmoe@gmail.com` (del propietario; `f3d@gmail.com` ya no existe). Demo con contraseña acordada y no versionada: `admin.fraktal@fraktal3d.co`, `gestor.fraktal@fraktal3d.co`, `cliente.fraktal@fraktal3d.co` (Fraktal Lab); `admin.nodo@fraktal3d.co`, `gestor.nodo@fraktal3d.co`, `cliente.nodo@fraktal3d.co` (Nodo 3D). El tenant `FRK` y `rolleresmoe@gmail.com` son datos reales del usuario: no borrar.
- Frontend: roles alineados a `F3D/ADMIN/MANAGER/CUSTOMER`; build de 10 páginas.
- `src/lib/database.types.generated.ts` contiene los tipos generados de F3DB y `src/lib/supabase.ts` los usa.
- Vercel: variables actualizadas según el usuario; preview `https://f3-d-git-dev-sebastian-gomez-villarreals-projects.vercel.app` protegido por Vercel Authentication.
- Imágenes de producto: placeholders SVG en `public/products/` y `products.image_url` actualizado; reemplazar por fotos reales en Storage.

## Dashboard completado (2026-12-08)

- Rutas: `/dashboard`, `/orders`, `/payments`, `/documents`, `/profile`, `/admin`, `/store`, `/seguimiento` (pública).
- F3D es plataforma: selector de tenant en Pedidos, Pagos, Documentos, Inventario y Usuarios; Empresas (crear/editar/activar) y suscripciones visibles.
- ADMIN de tenant: inventario, categorías, usuarios, pagos, documentos y pedidos de su tenant. MANAGER: CRUD de inventario/categorías, pedidos (ver y cambiar estado), documentos y alta de CUSTOMER; sin pagos, empresas ni edición de roles/estados. CUSTOMER: sus pedidos/pagos/documentos.
- Tienda multitenant: cualquier visitante o usuario ve el catálogo global con selector "Todas las empresas" o por empresa. El checkout solo acepta productos del tenant del usuario; el carrito bloquea ítems de otra empresa con un mensaje claro.
- Checkout: RPC `public.place_order` atómica (precio real, stock, tenant, notificación a ADMIN y MANAGER). Los INSERT directos en `orders`/`order_items` están revocados por RLS.
- Alta de usuarios: Edge Function `admin-create-user` (JWT obligatorio) crea la cuenta Auth con `email_confirm: true` y asigna rol/tenant validando al llamante. F3D → CUSTOMER/MANAGER/ADMIN; ADMIN → CUSTOMER/MANAGER; MANAGER → CUSTOMER.
- Seguridad: triggers `protect_profile_fields`, `protect_profile_insert` y `handle_new_user`; un CUSTOMER no puede cambiar rol/tenant/estado ni escribir en otro tenant.
- Registro: el perfil lo crea el trigger `on_auth_user_created` desde `raw_user_meta_data`; con confirmación de email activa el formulario muestra "revisa tu correo" en vez de redirigir.
- Cuentas inactivas: bloqueadas al iniciar sesión y al recargar (`/login?inactive=1`).
- Borrados: productos/documentos/pagos/usuarios/empresas usan desactivación o verificación de filas; no se borran empresas en cascada.
- Validación: `pnpm build` (10 páginas), Playwright con los 7 usuarios y checkout invitado multi-tenant, pruebas REST de RLS y checkout. No hay test runner, lint ni typecheck.

## Configurador de estanterías (2026-12-08)

- Ruta propia `/configurador` (`src/pages/configurador.astro`), con acceso desde el navbar, el CTA principal del hero, la tarjeta "Estanterías modulares" y el footer. No modifica la tienda ni el checkout.
- Interfaz React (`src/apps/ConfiguratorApp.tsx` + `src/components/configurator/`): grid de nodos clickeable, presets Completo/Marco/Limpiar, medidas en mm (módulo, varilla cuadrada, holgura, brazo, grosor, refuerzo), resumen de piezas y descarga STL.
- Geometría y exportación 100 % cliente, sin dependencias ni red: `src/lib/forge/mesh.ts` (unión de rectángulos extruida), `stl.ts` (STL binario) y `configurator.ts` (nodos/brazos, tipos L/T/X/recto, validación, listas de corte y acomodo en cama de 220 mm).
- Las piezas se generan como mallas cerradas (cada arista dos veces) y se acomodan planas para el slicer; el STL incluye solo conectores. Los brazos son pestañas planas: no son sockets; las varillas y repisas se cortan aparte (medida por módulo mostrada en la UI).
- Aún no persiste configuraciones ni registra descargas: `shelf_configurations`, `stl_files` y `stl_downloads` siguen sin uso desde el frontend.
- El STL contiene todas las piezas como una sola malla; en selecciones grandes (hasta 7×7 nodos) el conjunto supera una cama 220×220 y el usuario debe dividir en objetos y imprimir por lotes. El filamento se reporta al 100 % sólido.
- La página usa un navbar estático propio (`ConfiguratorNav.astro`), sin `AuthProvider` ni llamadas a Supabase.
- Validación: `pnpm build` (12 páginas), prueba Node de manifold/volumen y descarga real con Playwright (STL de 36 684 bytes, 732 caras, caja 219×219×6 mm). No hay test runner ni lint; el arnés de malla fue ad hoc y no quedó versionado.

## Roles y permisos (2026-12-08)

| Acción | F3D | ADMIN | MANAGER | CUSTOMER |
|---|---|---|---|---|
| Empresas / suscripciones | ✅ | ❌ | ❌ | ❌ |
| Selector de tenant | ✅ | propio | propio | — |
| Comprar en cualquier empresa | ✅ | ✅ | ✅ | ✅ |
| Seguimiento público (número + email) | ✅ | ✅ | ✅ | ✅ |
| Inventario (crear/editar/borrar) | ✅ | ✅ | ✅ | ❌ |
| Categorías (CRUD) | ✅ | ✅ | ✅ | ❌ |
| Pedidos (ver / cambiar estado) | ✅ | ✅ | ✅ | propios, todas las empresas |
| Pagos | ✅ | ✅ | ❌ | propios |
| Documentos | ✅ | ✅ | ✅ | ❌ |
| Usuarios: crear | cualquiera | CUSTOMER/MANAGER | CUSTOMER | ❌ |
| Usuarios: editar rol/estado | ✅ | ✅ | ❌ | ❌ |

- Helpers: `is_f3d()`, `is_tenant_admin()`, `is_tenant_manager()`, `current_client_id()`.
- Policies del gestor: `products_manage_manager`, `categories_manage_manager`, `orders_read_manager`, `orders_update_manager`, `profiles_read_manager` y las de storage/documents con manager en su carpeta. `clients` solo permite lecturas activas (necesarias para el selector de la tienda); la gestión sigue siendo de F3D.
- `protect_profile_fields` y `protect_profile_insert` permiten al ADMIN asignar `ADMIN`, `MANAGER` o `CUSTOMER`; nunca F3D.

## Checkout invitado (2026-12-08)

- `orders.customer_id` es nullable. Los datos de compra sin cuenta se guardan en `guest_name`, `guest_email`, `guest_phone` y `guest_address`, con el check `orders_customer_or_guest`.
- RPC `place_order_guest(p_items jsonb, p_guest jsonb, p_notes text)` (`SECURITY DEFINER`, ejecutable por `anon` y `authenticated`):
  - valida nombre/email/teléfono/dirección y el carrito;
  - agrupa por empresa y crea **una orden por tenant**;
  - usa `products.price`, valida stock y lo descuenta;
  - notifica a ADMIN y MANAGER de cada tenant;
  - devuelve `[{id_order, order_number, total, client_id, client_name}]`.
- Límites antiabuso: 50 líneas, cantidad 1–100 por producto y máximo 5 pedidos/hora por correo.
- UI: `CartDrawer` muestra el formulario de invitado cuando no hay sesión; Pedidos y Dashboard muestran nombre, email, teléfono, dirección y badge "Invitado".
- El invitado no puede consultar sus pedidos después (no tiene sesión) ni recibe correo de confirmación; Resend sigue pendiente.

## Modelo de cliente y seguimiento (2026-12-08)

- `CUSTOMER` se mantiene como rol de comprador. `profiles.client_id` es solo la tienda de origen y **no limita compras**. Los clientes nuevos se registran sin empresa (`client_id = null`); los existentes conservan su tienda de origen.
- Perfil básico: `first_name`, `last_name`, `email`, `phone`, `address`, `city`, `department`, `country` (default `Colombia`), `document_type`, `document_number`.
- `place_order` autenticado es multi-tenant: agrupa por empresa, crea una orden por tenant con `customer_id = auth.uid()`, usa precios reales, descuenta stock y devuelve todas las órdenes.
- `track_order(p_order_number, p_email)` es público: exige que el email coincida con `guest_email` o con el email del perfil del cliente; devuelve estado, fecha, total, empresa e ítems, sin datos personales.
- UI: `/seguimiento` con formulario número + email; enlaces en navbar y footer; el éxito de invitado enlaza a seguimiento con el número precargado.
- Cliente registrado ve Dashboard (resumen de sus pedidos), Pedidos (todas las empresas), Pagos (sus recibos), Tienda y Perfil. No ve Documentos ni Administración.
- Registro: sin selector de empresa; incluye dirección, ciudad, departamento, país y documento (opcional).
- El panel de staff (ADMIN/MANAGER/F3D) sigue viendo invitados con nombre, email, teléfono y dirección en el detalle del pedido.

## Entorno local MySQL

- MySQL 8.0.46 está activo en `localhost:3306`; el schema `F3D` existe.
- Se creó `db/mysql/F3D_schema.sql` con el modelo 3D: tenants, roles F3D/ADMIN/CUSTOMER, planes, suscripciones, catálogo, pedidos, pagos, configurador STL, producción y auditoría.
- El script está validado sintácticamente con un parser MySQL (41 sentencias). La ejecución la hará el usuario desde Workbench; la CLI no tiene credenciales. Workbench tiene las conexiones `root` y `3ird`.
- Verificación posterior: `db/mysql/verify.sql`.
- MySQL local **no reemplaza** Supabase Auth/Storage/RLS. La app sigue usando Supabase hasta que se defina una capa API.

## Limitaciones

- No hay test runner, lint ni typecheck; la validación es `pnpm build` + Playwright manual.
- El MCP de Supabase permite escritura, pero las migraciones deben aplicarse también desde `supabase/migrations/` para reproducibilidad.
- Las fotos de producto siguen siendo SVG de marca; no hay imágenes reales.
- El registro público depende de la configuración de email de Supabase; con confirmación activa el usuario debe confirmar antes de entrar.
- Eliminar un perfil desde la UI no existe: se desactiva la cuenta (el usuario de `auth.users` se conserva).
- MANAGER no puede leer `subscriptions` ni insertar notificaciones para otros usuarios por RLS: la tarjeta de suscripción no se muestra y la alerta de stock bajo al editar producto se omite para ese rol.
- La Edge Function `admin-create-user` está desplegada en F3DB; si se recrea el proyecto, hay que volver a desplegarla (`supabase/functions/admin-create-user`).
- El checkout invitado no envía correo de confirmación (Resend pendiente). El invitado puede consultar el estado en `/seguimiento` con número + email, pero no tiene historial de cuenta.
- `place_order_guest` limita a 5 pedidos/hora por correo; `track_order` no tiene captcha ni rate limit (solo exige número + email exactos).
- Los clientes nuevos quedan con `client_id = null`: ven Pagos propios, pero no Documentos ni Administración. Si un tenant necesita adjuntar documentos a un cliente, debe crearlo desde su panel (conserva `client_id`).
- `PROJECT_CONTEXT.md` y partes de `AGENTS.md` pueden mencionar el dominio anterior; este archivo manda para el estado actual.
