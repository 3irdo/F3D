# Conexión Supabase + Vercel — Fraktal 3D

Última actualización: 2026-12-08

## Estado actual

- Repositorio GitHub: `https://github.com/3irdo/F3D`
- La app Astro compila en local contra F3DB mediante `.env.local`.
- Proyecto Supabase asignado: **F3DB** (`smzexmtukiagkvduyigt`, región `us-east-1`).
- MCP conectado a F3DB.
- Esquema aplicado con 4 migraciones: core, RLS, seed y security hardening.
- 17 tablas, 2 tenants demo, 5 productos 3D, 3 planes, 2 suscripciones y 4 buckets.
- `opencode.json` apunta a F3DB.
- La credencial MCP vieja estaba asociada a Clubest; se eliminó de `mcp-auth.json` para forzar el login de F3DB.
- `supabase/.temp/` se eliminó para no reutilizar el vínculo de Clubest.
- `.env.local` ya tiene la URL de F3DB y su publishable key; `/auth/v1/health` responde 200.
- Vercel preview: `https://f3-d-git-dev-sebastian-gomez-villarreals-projects.vercel.app`.
- El preview está protegido por **Vercel Authentication**; para probarlo públicamente hay que desactivar esa protección en Preview o usar un bypass de automatización.
- Imágenes de producto: se añadieron SVG de marca en `public/products/` y se actualizó `products.image_url`.

## 1. Crear el proyecto en Supabase

### Opción A — Dashboard (recomendada)

1. Entra a <https://supabase.com/dashboard>.
2. **New project**.
3. Organización: la tuya.
4. Nombre: `F3D` o `fraktal-3d`.
5. Región: **South America (São Paulo) — `sa-east-1`** (la más cercana a Medellín).
6. Plan: Free para desarrollo.
7. Database password: genera una contraseña fuerte y guárdala en un gestor de contraseñas. No la subas al repo.
8. Crear y esperar a que termine el aprovisionamiento.

### Opción B — CLI

Requiere un token válido con permisos `organization_projects_create` y `organizations_read`.

```bash
export SUPABASE_ACCESS_TOKEN='sbp_...'
npx supabase orgs list
npx supabase projects create F3D \
  --org-id <ORG_ID> \
  --db-password '<PASSWORD>' \
  --region sa-east-1 \
  --size micro
```

## 2. Obtener credenciales

En el proyecto nuevo:

- **Project Settings → API**
  - Project URL
  - Publishable key (`sb_publishable_...`) o anon key legacy
- **Project Settings → General**
  - Project ref

Guarda el project ref y las claves.

## 3. Configurar el entorno local

Crea `.env.local` (ignorado por Git) con:

```env
PUBLIC_SUPABASE_URL=https://<PROJECT_REF>.supabase.co
PUBLIC_SUPABASE_ANON_KEY=sb_publishable_...
SUPABASE_ACCESS_TOKEN=sbp_...
```

`SUPABASE_ACCESS_TOKEN` es solo para CLI/CI, nunca para el cliente ni para Vercel.

Después actualiza `opencode.json`:

```json
"url": "https://mcp.supabase.com/mcp?project_ref=<PROJECT_REF>&read_only=true",
"enabled": true
```

## 4. Enlazar y aplicar migraciones

```bash
npx supabase link --project-ref <PROJECT_REF>
npx supabase db push
```

Antes hace falta crear la línea base en `supabase/migrations/` y la migración 3D. Actualmente las migraciones heredadas están en `src/supabase/migrations/` y no representan el esquema real.

## 5. Crear recursos de Supabase

### Auth

En **Authentication → URL Configuration**:

- Site URL: `https://<dominio-vercel>` (o `http://localhost:4321` mientras pruebas)
- Redirect URLs:
  - `http://localhost:4321/**`
  - `https://<dominio-vercel>/**`
  - `https://*.vercel.app/**` si usarás previews

### Storage

Crear buckets:

| Bucket | Público | Uso |
|---|---|---|
| `products` | Sí | Imágenes de productos |
| `avatars` | Sí | Avatares |
| `documents` | No | Facturas/contratos con URL firmada |
| `stl` | No | Archivos STL privados |

Aplicar políticas de storage por tenant en las migraciones.

### RLS

Aplicar el modelo de `docs/ecommerce-3d-data-model.md`:

- F3D: administrador de plataforma, `client_id = NULL`.
- ADMIN: solo su tenant.
- CUSTOMER: solo sus pedidos/configuraciones.

## 6. Conectar Vercel

1. Entra a <https://vercel.com/new>.
2. Importa el repositorio `3irdo/F3D`.
3. Framework Preset: **Astro**.
4. Root Directory: `./`.
5. Build Command: `pnpm build` (Vercel suele detectarlo).
6. Output Directory: `dist`.
7. Install Command: `pnpm install`.
8. Environment Variables:
   - `PUBLIC_SUPABASE_URL` → Project URL del proyecto nuevo.
   - `PUBLIC_SUPABASE_ANON_KEY` → Publishable/anon key del proyecto nuevo.
9. Deploy.

No necesitas `@astrojs/vercel` para `output: 'static'`; Vercel sirve `dist` directamente.

## 7. Después del primer deploy

1. Copia el dominio de producción de Vercel.
2. Vuelve a Supabase → Auth → URL Configuration y actualiza Site URL/Redirect URLs con ese dominio.
3. Si usas previews de Vercel, añade `https://*.vercel.app/**`.
4. Verifica el login desde el dominio de Vercel.
5. Si cambias variables `PUBLIC_*`, haz **Redeploy** en Vercel: Astro las incrusta en build time.

## 8. Checklist de verificación

- [ ] Proyecto Supabase nuevo creado (no Clubest).
- [ ] Project ref y claves guardadas.
- [ ] `.env.local` creado y no versionado.
- [ ] `opencode.json` apunta al nuevo project ref.
- [ ] Migraciones aplicadas.
- [ ] Buckets y RLS configurados.
- [ ] Vercel importó `3irdo/F3D`.
- [ ] Variables `PUBLIC_*` configuradas en Vercel.
- [ ] Deploy exitoso.
- [ ] Auth Site URL/Redirects actualizados.
- [ ] Login y catálogo probados en el dominio de Vercel.

## 9. Qué falta decidir

- Nombre definitivo del proyecto/dominio.
- Si se usará un dominio propio.
- Si las migraciones 3D se aplican directamente o se prueba antes en una rama de Supabase.
- Si el token de Supabase se usará solo localmente o también en CI.

## Crear el usuario F3D

`public.profiles` no crea credenciales. El usuario debe existir primero en `auth.users`.

1. Supabase Dashboard → **Authentication → Users → Add user**.
2. Email: `f3d@gmail.com` (o el correo que uses).
3. Password: la que elijas.
4. Marca **Auto Confirm User**.
5. Ejecuta en SQL Editor:

```sql
insert into public.profiles (id, client_id, id_role, first_name, last_name, email, is_active)
select
  u.id,
  null,
  (select id_role from public.roles where name = 'F3D'),
  'F3D',
  'Admin',
  u.email,
  true
from auth.users u
where u.email = 'f3d@gmail.com'
on conflict (id) do update set
  client_id = null,
  id_role = (select id_role from public.roles where name = 'F3D'),
  email = excluded.email,
  is_active = true;
```

6. Verifica:

```sql
select u.email, p.email as profile_email, r.name as role, p.client_id
from auth.users u
left join public.profiles p on p.id = u.id
left join public.roles r on r.id_role = p.id_role
where u.email = 'f3d@gmail.com';
```

7. Entra a `/login` con `f3d@gmail.com` y la contraseña definida en el paso 3.

## Usuarios demo de F3DB

| Email | Rol | Tenant |
|---|---|---|
| `sgvmoe@gmail.com` | F3D | — (plataforma, cuenta del propietario) |
| `admin.fraktal@fraktal3d.co` | ADMIN | Fraktal Lab |
| `gestor.fraktal@fraktal3d.co` | MANAGER | Fraktal Lab |
| `cliente.fraktal@fraktal3d.co` | CUSTOMER | Fraktal Lab |
| `admin.nodo@fraktal3d.co` | ADMIN | Nodo 3D |
| `gestor.nodo@fraktal3d.co` | MANAGER | Nodo 3D |
| `cliente.nodo@fraktal3d.co` | CUSTOMER | Nodo 3D |

`f3d@gmail.com` ya no existe. El tenant `FRK` y `rolleresmoe@gmail.com` son datos reales: no borrar.

La contraseña demo se acuerda con el equipo y **no se versiona**. Los perfiles se crean solos en los registros nuevos: el trigger `on_auth_user_created` lee `client_id`, `full_name` y `phone` de `raw_user_meta_data` y asigna siempre el rol `CUSTOMER`.

## Alta de usuarios desde Administración

La Edge Function `admin-create-user` (`supabase/functions/admin-create-user/`) crea la cuenta con `auth.admin.createUser` y `email_confirm: true`. Valida el JWT del llamante y sus permisos:

- F3D: CUSTOMER, MANAGER o ADMIN en cualquier tenant.
- ADMIN: CUSTOMER o MANAGER en su tenant.
- MANAGER: CUSTOMER en su tenant.
- CUSTOMER: 403.

La service role solo existe dentro de la función; nunca se envía al navegador. Si se recrea el proyecto hay que redesplegarla.

Si Supabase tiene la confirmación de email activada, `/register` crea la cuenta, muestra "revisa tu correo" y no inicia sesión hasta confirmar. Para pruebas locales se puede desactivar en **Authentication → Providers → Email → Confirm email**.
