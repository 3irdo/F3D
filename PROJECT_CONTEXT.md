> **Legacy context — Clubest / archery.** This file preserves the database, RLS and tenant notes from the previous project. For the current Fraktal 3D product and branding state, read `context.md` first. Do not use the Clubest landing copy or mint/green palette as current guidance.

# Clubest — Project Context

## Stack
Astro 5 (static) / React 19 / TypeScript / TailwindCSS 3 / Supabase (PostgREST 14.5)

## Commands
| Command | What |
|---|---|
| `pnpm start` | Dev server (`astro dev`) |
| `pnpm build` | Static build (`astro build`) |
| `pnpm preview` | Preview build |

No test/lint/typecheck scripts.

## Env (in `.env`, all `PUBLIC_`)
```
PUBLIC_SUPABASE_URL=https://wtrocjejoafomvgntghz.supabase.co
PUBLIC_SUPABASE_ANON_KEY=sb_publishable_Lu837moEsJj0wZOOfA6dow_ig26HODT
```
`SUPABASE_ACCESS_TOKEN` (not PUBLIC_) for infra management. Service role key at `/api-keys`.

## Repo Structure
```
src/
  pages/              — Astro routes (index, login, register, dashboard, admin, store, …)
  apps/               — React entrypoints (AdminApp, DashboardApp, StoreApp, …)
  components/
    navigation/       — Navbar (UserMenu, NotificationPanel), Sidebar, LandingNavbar wrapper
    profile/          — ProfileInfo (edit + avatar upload)
    admin/            — InventoryManagement, UserManagement
    dashboard/        — DashboardStats, QuickActions, RecentActivity
    forms/            — LoginForm, RegisterForm (has club selector)
    store/            — ProductGrid (sort, stock, tenant filter)
    trainings/        — TrainingCalendar
    payments/         — PaymentsHistory
    documents/        — DocumentManager
    landing/          — HeroSection, ProductsSection, AboutSection, ContactSection
    auth/             — ProtectedRoute
    providers/        — AppProviders (AuthProvider + CartProvider)
    ui/               — Button, Card, Input, LoadingSpinner, Modal, StatCard
  context/            — AuthContext (session, profile, login/logout/refreshProfile, hasRole)
  layouts/            — HtmlLayout.astro, ReactDashboardLayout.tsx
  lib/
    supabase.ts       — Typed Supabase client
    auth.ts           — login, logout, register(clientId), getSession, getCurrentUser
    database.types.ts — Generated types
    withBase.ts       — Prefixes paths with BASE_URL
    api/
      clients.ts      — getClients()
      profiles.ts     — CRUD + uploadProfileImage / deleteProfileImage
      products.ts     — CRUD + uploadProductImage / deleteProductImage (getProducts accepts optional clientId)
      sales.ts        — CRUD on sales + sale_details
      trainings.ts    — CRUD on trainings
      memberships.ts  — CRUD on memberships
      payments.ts     — CRUD on payments
      documents.ts    — CRUD + upload/delete file + reorder
      notifications.ts — CRUD + notifyRole()
  supabase/migrations/ — SQL migrations
```

## Database (all tenant tables have `client_id`)
| Table | Key Columns | RLS | Notes |
|---|---|---|---|
| `clients` | `id_client PK, name, logo_url, primary_color, secondary_color` | Public SELECT | No write policies |
| `profiles` | `id PK (auth.users FK), client_id, id_role→roles, first_name, last_name, email, phone, image_url, is_active` | `id=auth.uid()` self-service + `client_id` subquery for admin mgmt | `roles`: ADMIN/COACH/MEMBER |
| `products` | `id_product PK, client_id, name, description, price, stock, image_url, is_active` | SELECT: public true; INSERT/UPDATE/DELETE: `client_id` subquery | |
| `trainings` | `id_training PK, client_id, coach_id, date, time, capacity, status` | All scoped by `client_id` | |
| `user_training` | `id_training, id_user, attendance` | RLS on, no policies | Only accessed via parent |
| `payments` | `id_payment PK, client_id, id_user, amount, concept, payment_method` | All scoped by `client_id` | |
| `memberships` | `id_membership PK, client_id, id_user, type, start_date, end_date, status` | All scoped by `client_id` | |
| `sales` | `id_sale PK, client_id, id_user, total, created_at` | All scoped by `client_id` | |
| `sale_details` | `id_sale, id_product, quantity, unit_price` | RLS on, no policies | Only accessed via parent |
| `documents` | `id_document PK, client_id, user_id, title, file_name, file_type, size_bytes, file_url, sort_order` | All scoped by `client_id` | |
| `notifications` | `id_notification PK, client_id, user_id, title, message, type, link, is_read, created_at` | All scoped by `user_id` | |

### Storage Buckets
| Bucket | Public | Path |
|---|---|---|
| `products` | Yes (SELECT only) | `{clientId}/{productId}.{ext}` |
| `documents` | Yes | `{clientId}/{timestamp}_{filename}` |
| `avatars` | Yes | `{clientId}/{userId}.{ext}` |

## RLS Summary
- `documents`, `memberships`, `payments`, `sales`, `trainings`: all commands scoped by `client_id` subquery
- `products`: SELECT public `true` (anyone sees all products); INSERT/UPDATE/DELETE scoped by `client_id`
- `profiles`: self-service (`id=auth.uid()`) + client-scoped for admin operations
- `notifications`: scoped by `user_id`
- `clients`, `roles`: public SELECT only
- `sale_details`, `user_training`: RLS on, no policies (accessed only through parent tables)

## Pages & Key Components
| Route | App/Form | Auth? | Notes |
|---|---|---|---|
| `/` | — | No | Landing: Navbar, Hero, ProductsSection (client:load), About, Contact |
| `/login` | LoginForm | No | |
| `/register` | RegisterForm | No | Club selector → `register(…, clientId)` |
| `/store` | StoreApp | No | ProductGrid (sort, stock, tenant filter, "All Clubs" default). Public. |
| `/dashboard` | DashboardApp | Yes | Stats, quick actions, activity feed |
| `/admin` | AdminApp | Yes | InventoryManagement, UserManagement |
| `/training` | TrainingApp | Yes | TrainingCalendar |
| `/payments` | PaymentsApp | Yes | PaymentHistory |
| `/documents` | DocumentsApp | Yes | DocumentManager |
| `/profile` | ProfileApp | Yes | ProfileInfo (edit + avatar upload) |

## Auth Flow
- `supabase.auth.signInWithPassword` / `signOut`
- `AuthContext` caches session/user/profile globally
- `ProtectedRoute` redirects to `/login` if no session (dashboard/admin/training/payments/documents/profile)
- `RoleRoute` + `hasRole()` for role-based access
- Registration: selects club from dropdown → `register(email, password, fullName, phone, clientId)` → creates auth user + profile with `client_id` + MEMBER role
- Store is public (no ProtectedRoute). Unauthenticated users default to "All Clubs" view.

## Features
1. **Auth** — Login, register with club selection, logout
2. **User Menu** — Header avatar dropdown (same on landing page when logged in)
3. **Notifications** — Bell dropdown, mark read/all read, delete, auto-created on signup/payments/trainings/role changes/low stock
4. **Product CRUD** — Create/edit/delete with image; store has sort (price/name), stock filter, tenant filter, public access
5. **Training Calendar** — Schedule/complete/cancel
6. **Payments** — Register, history with user filter
7. **Memberships** — Create/edit/delete
8. **Sales** — Register with cart
9. **Documents** — Upload/download/delete/drag-reorder
10. **User Management** — Edit role/status, view related payments & memberships
11. **Dashboard** — Stats, quick actions, activity feed

## Responsive Design
- All page headers (title + action btn) stack vertically on mobile: `flex-col sm:flex-row`
- Form 2-column grids collapse to single column: `grid-cols-1 sm:grid-cols-2`
- Store filter bar stacks on mobile
- Modals use tighter padding on mobile: `p-4 sm:p-6`, title `text-xl sm:text-2xl`

## Key Files Added/Modified This Session
- `src/lib/api/clients.ts` — NEW: getClients()
- `src/components/navigation/LandingNavbar.tsx` — NEW: wraps Navbar with AppProviders for landing page
- `src/lib/api/products.ts` — getProducts() accepts optional clientId (null = all)
- `src/lib/auth.ts` — register() now accepts clientId param
- `src/components/forms/RegisterForm.tsx` — added club selector dropdown
- `src/components/store/ProductGrid.tsx` — sort, stock, tenant filter; defaults to All Clubs when unauthenticated
- `src/apps/StoreApp.tsx` — removed ProtectedRoute/RoleRoute (public store)
- `src/pages/index.astro` — uses LandingNavbar, ProductsSection client:load
- `src/components/navigation/Navbar.tsx` — landing version shows UserMenu when logged in
- All admin/training/payments/documents pages — responsive headers (flex-col on mobile)
- UI Modal — responsive padding & title size

## Critical Rules
1. **Base path**: Always `withBase('/path')`, never hardcode `/clubest`
2. **Multi-tenant**: RLS enforced at DB layer + every API call scopes by `client_id`. Products SELECT is public (anyone sees all)
3. **API pattern**: Each table gets own file with explicit CRUD functions
4. **Error handling**: `console.error(error)` then `throw error`
5. **Path alias**: `@/*` → `src/*`
6. **Public env vars**: All `PUBLIC_`, committed in `.env`

## Test User
Email: `test@gmail.com` | Role: ADMIN | Client: `61018d17-beb6-42ef-9665-e9a6269639b0` | Profile: `b8a70c84-9a9e-438b-b3ba-d31422b6c2d8`
