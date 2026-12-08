# Project skills — Clubest

Installed project-locally on 2026-12-07. OpenCode 2.4.5 discovers them from `.opencode/skills/`; nothing was installed globally.

| Skill | Source | Commit | License | Adaptation |
|---|---|---|---|---|
| `supabase` | https://github.com/supabase/agent-skills | `c9be0e9` | MIT | Added Clubest note: Astro static + client-only `supabase-js`, no `@supabase/ssr`, tenant `client_id` rule. |
| `supabase-postgres-best-practices` | https://github.com/supabase/agent-skills | `c9be0e9` | MIT | None; generic Postgres/RLS guidance. |
| `react-best-practices` | https://github.com/vercel-labs/agent-skills | `5a37a63` | MIT (declared in `SKILL.md`; upstream README states MIT) | Renamed to match directory; added Astro/React 19 adaptation and excluded Next.js-only rules. |
| `playwright-best-practices` | https://github.com/currents-dev/playwright-best-practices-skill | `0b75b58` | MIT (`LICENSE.md`) | Added Clubest note: no test runner yet, pnpm, `/clubest` base path, Playwright MCP available. |
| `token-efficient-development` | Project-owned | — | MIT | Written for this project; includes compact stack snapshot and quality gate. |

## Agent allowlists

| Agent | Mode | Skills |
|---|---|---|
| `ecommerce-lead` | primary | `token-efficient-development` |
| `project-analyst` | subagent (read-only) | `token-efficient-development` |
| `frontend-dev` | subagent | `react-best-practices`, `playwright-best-practices` |
| `supabase-dev` | subagent | `supabase`, `supabase-postgres-best-practices` |
| `qa-reviewer` | subagent (read-only) | `playwright-best-practices`, `supabase`, `supabase-postgres-best-practices` |

Agents do not set a `model`; they inherit the active DeepSeek model. No provider, model, API key, or MCP configuration was changed.

## Validation

- `.opencode/skills/*/SKILL.md` frontmatter parsed; every `name` matches its directory.
- OpenCode advertised all five skills in the session.
- `opencode debug agents` listed all five agents with the expected skill allowlists.
- `diff -rq` against the original archive: application files are unchanged.
- No copies under `~/.config/opencode/skills`, `~/.claude/skills`, or `~/.agents/skills`.

## Known limitations

- The repo has no test runner, lint, or typecheck script. `pnpm build` is the current validation step; the Playwright skill is installed but no Playwright config or dependency was added.
- `opencode models` does not list `deepseek-reasoner` in this environment. The active session reports `deepseek/deepseek-flash`. No model configuration was modified.
- The directory is not a git repository, so diff review must use file comparison until `git init` is done by the project owner.
