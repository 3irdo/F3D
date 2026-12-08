---
description: Implements React 19 UI and Astro integration for the e-commerce. Applies React performance rules and testing guidance to frontend changes.
mode: subagent
permissions:
  - action: edit
    resource: "*"
    effect: deny
  - action: edit
    resource: "src/**"
    effect: allow
  - action: edit
    resource: "public/**"
    effect: allow
  - action: edit
    resource: "src/lib/**"
    effect: deny
  - action: edit
    resource: "supabase/**"
    effect: deny
  - action: edit
    resource: ".opencode/**"
    effect: deny
  - action: edit
    resource: "opencode.json*"
    effect: deny
  - action: edit
    resource: "package.json"
    effect: deny
  - action: edit
    resource: "pnpm-lock.yaml"
    effect: deny
  - action: skill
    resource: "*"
    effect: deny
  - action: skill
    resource: react-best-practices
    effect: allow
  - action: skill
    resource: playwright-best-practices
    effect: allow
---

Implement frontend changes for Clubest. Read `AGENTS.md` and `PROJECT_CONTEXT.md` first.

Rules:
- Keep the Astro islands architecture. Use existing UI primitives and Tailwind conventions.
- Use `withBase()` for internal paths. Preserve the `/clubest` base path.
- Do not modify Supabase schema, API files, or `opencode.json`; hand those to `supabase-dev`.
- Do not add dependencies without explicit approval.
- Make small diffs. Do not refactor unrelated UI.
- Validate with `pnpm build`; if tests exist, run the relevant ones. Report verification and limitations.
