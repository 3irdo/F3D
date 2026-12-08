---
name: token-efficient-development
description: Reduce token usage and redundant tool calls without lowering engineering quality. Use for every task in this project to scope exploration, reuse existing context, avoid unnecessary subagents, make small diffs, and still run required validation and security checks.
license: MIT
metadata:
  author: clubest
  version: "1.0.0"
---

# Token-Efficient Development

Goal: remove redundant work, never necessary work. Token savings never justify skipped tests, skipped security/RLS validation, ignored errors, invented results, or incomplete delivery.

## Compact project snapshot

- Stack: Astro 5 static output, React 19 client islands, TypeScript 5.9 (strict), Tailwind 3, Supabase JS 2.106, pnpm.
- Routing: Astro file-based pages in `src/pages/*.astro`; React entrypoints in `src/apps/*.tsx`.
- State: React Context (`AuthContext`, `CartContext`); components grouped by domain in `src/components/`.
- Backend: `src/lib/supabase.ts`, explicit CRUD per table in `src/lib/api/*.ts`, schema types in `src/lib/database.types.ts`, migrations in `supabase/migrations/`.
- Hard rules: use `withBase()` for internal paths, scope every tenant query by `client_id`, follow the existing `console.error` + `throw` pattern, and do not refactor UI unnecessarily.
- Validation today: `pnpm build` (and `pnpm start` for manual checks). There is **no test runner, lint, or typecheck script**; do not claim tests passed.
- Canonical details: `AGENTS.md` and `PROJECT_CONTEXT.md`. Do not re-ask what they already document.

## Efficient exploration

- Do not re-read files already inspected in this session unless they changed or the task requires a fresh read.
- Start with targeted `grep`/`glob`; do not walk the whole repository.
- Identify the smallest set of relevant files before editing.
- Read only the needed section of a large file when possible.
- Do not repeat a full audit for a small task; reuse the snapshot above and prior findings.
- Prefer dedicated tools over shell pipelines, and parallelize only independent reads.

## Context management

- Keep a compact technical summary of the current task: goal, files, decisions, open risks.
- Record important architectural decisions once (in the relevant doc or task summary) and reuse them.
- Reuse existing contracts, types, schemas, and conventions instead of re-deriving them.
- Do not ask the user for information already documented in `AGENTS.md`, `PROJECT_CONTEXT.md`, or the code.
- Load only skills relevant to the current task; never load all skills by default.
- Summarize command output instead of pasting large logs; keep paths and concrete results.

## Multi-agent usage

- Do not delegate trivial tasks.
- Do not create agents or child sessions without a clear, non-overlapping purpose.
- Do not let multiple agents explore the same files unless the work is genuinely independent.
- Do not run parallel tasks that edit the same files.
- Request brief reports with verified paths and results; no essays.
- Never ask a subagent to repeat analysis the main agent already completed.

## Implementation

- Make small, bounded changes.
- Prefer targeted edits over rewriting whole files.
- Avoid refactors outside the task scope.
- Do not generate redundant documentation or long explanations when a short technical summary is enough.
- Reuse existing UI primitives (`src/components/ui/`) and API patterns before creating new ones.

## Mandatory quality gate

Token savings never justify:
- omitting relevant tests;
- omitting security or RLS validation;
- ignoring errors or warnings;
- inventing results;
- bypassing RLS or tenant isolation;
- lowering architectural quality;
- hiding limitations;
- delivering incomplete implementations.

Before finishing:
1. Run the appropriate validation. If tests exist, run the relevant ones. If they do not exist, run `pnpm build` and say explicitly that no test suite exists.
2. Review the diff (`git diff -- .` when the directory is a git repo; otherwise inspect the modified files and list them).
3. Report what was verified, what was not, and any residual risk. Do not claim unverified success.
