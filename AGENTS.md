# Fraktal 3D — Agent Guide

## Product

Fraktal 3D is a platform for 3D-printing companies:

- **B2B:** e-commerce SaaS for companies selling 3D-printed furniture (catalog, orders, personalization, tracking).
- **B2C:** configurator for modular shelves that generates a print-ready STL file.

Fraktal 3D does not manufacture or sell furniture directly and does not charge commissions. Revenue: B2B subscription + B2C STL download. Initial market: Medellín, Antioquia.

Read `context.md` first. `PROJECT_CONTEXT.md` is legacy Clubest/archery context; its Supabase schema, RLS and tenant notes remain useful until the domain migration.

## Stack

Astro 5 (static output) / React 19 / TypeScript (strict) / TailwindCSS 3 / Supabase (PostgREST 14.5) / pnpm.

## Commands

| Command | What |
|---|---|
| `pnpm start` | Dev server (`astro dev`) |
| `pnpm build` | Static build (`astro build`) |
| `pnpm preview` | Preview the static build |

No test, lint, or typecheck scripts exist. Do not add dependencies unless the task requires and the user approves.

## Repo structure

```
src/
  pages/          — Astro routes
  apps/           — React application entrypoints per feature
  components/     — Shared components by domain; ui/ primitives
  context/        — AuthContext, CartContext
  lib/
    supabase.ts        — Typed Supabase client (PUBLIC_ env vars)
    auth.ts            — login, logout, register, session helpers
    api/               — Explicit CRUD per table
    database.types.ts  — Supabase generated types
    withBase.ts        — Base-path helper
  styles/         — global.css, tokens.ts
  src/supabase/migrations/ — legacy SQL migrations (do not trust as schema source)
supabase/migrations/ — active F3DB migrations (applied 2026-12-08)
public/brand/     — Fraktal 3D icon asset
context.md        — Current product/development context
docs/db-audit.md  — Current Supabase audit
docs/ecommerce-3d-data-model.md — Target model and migration plan
docs/deployment-vercel-supabase.md — Supabase + Vercel checklist
docs/db/current-snapshot.json — DB reference snapshot
PROJECT_CONTEXT.md — Legacy Clubest context
```

## Current state

- Branding is Fraktal 3D: blue `#2880D8`, deep blue `#0A2540`, yellow `#F8D808`.
- Landing, navbar, auth, sidebar, footer and store labels are rebranded.
- The landing catalog is a static category showcase; the store remains dynamic.
- Legacy gym modules (trainings, memberships, payments, documents) and archery product data remain. Do not treat them as the final 3D catalog.
- The database still uses the old club/tenant schema. Do not change it without an explicit migration task.

## Critical rules

1. **Base path**: use `withBase('/path')` for internal URLs and assets. Do not hardcode `/clubest` or any base.
2. **Multi-tenant isolation**: every tenant query must include `.eq('client_id', clientId)`. Never omit it.
3. **Current context**: `context.md` is authoritative for the Fraktal 3D phase. `PROJECT_CONTEXT.md` is legacy but still useful for Supabase/RLS details.
4. **API pattern**: each table gets its own file with explicit CRUD functions (`getX`, `getXById`, `createX`, `updateX`, `deleteX`). No generic service classes.
5. **Error handling**: `console.error(error)` then `throw error`.
6. **Types**: `src/lib/database.types.ts` is the schema source of truth until migrations change it.
7. **Env vars**: client-exposed values use the `PUBLIC_` prefix. Never expose a service-role key.
8. **Brand**: use `BrandLogo` and the Tailwind tokens (`primary`, `accent-yellow`, `primary-dark`). Do not reintroduce mint/green or Clubest copy.
9. **Scope**: do not rebuild the UI or refactor the legacy domain unnecessarily. Keep diffs small and validate with `pnpm build`.

## When in doubt

- Read `context.md` first, then `PROJECT_CONTEXT.md` (legacy) for Supabase/RLS details.
- Follow `src/lib/api/*.ts` for CRUD and `src/components/landing/*` for the current visual language.
