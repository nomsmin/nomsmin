# Companion skills

Read in Phase 0 after running `scripts/check-companions.mjs`, and again in Phase 3 before design work.

Nodmin plans and builds the system. Companion skills make specific parts better. They're recommendations, never requirements: Nodmin works without them, just with less design polish and without the codebase graph.

## The recommended set

| Skill | Source | Role in a Nodmin build | Install |
| --- | --- | --- | --- |
| **Impeccable** | github.com/pbakaus/impeccable | Main UI skill: design direction, polish, critique, audit, anti-AI-slop. Owns visual design | `npx impeccable install` |
| **Emil Kowalski skills** | github.com/emilkowalski/skills | Motion, interaction details, library picks, mobile feel, break-ui stress tests | `npx skills add emilkowalski/skills` |
| **Graphify** | github.com/Graphify-Labs/graphify | Turns the codebase, schemas and docs into a searchable knowledge graph; essential in existing-project mode | `uv tool install graphifyy && graphify install` (or `pipx` / `pip`) |
| **Skill Creator** | github.com/anthropics/skills | Only for improving Nodmin itself, not needed to build sites | Plugin or `npx skills add anthropics/skills` |
| Taste Skill | github.com/leonxlnx/taste-skill | **Backup only.** Overlaps Impeccable. Use only if Impeccable is removed | — |

These install commands work across agents. Each installer detects Claude Code, Codex, Cursor, Gemini CLI and others. `npx skills add … -g -a <agent>` targets specific agents.

## Reading the check result

`check-companions.mjs` prints JSON with `installed`, `missing`, `overlaps` and `otherAdminSkills`. Act on it like this:

1. **Missing recommended skills:** tell the user what each adds in one line, with the exact install command. Installing is the user's call. If they decline, continue and note it in `decisions.md`.
2. **Installed twice in different agent folders** (for example `~/.claude/skills/impeccable` and `~/.agents/skills/impeccable`): that's normal. Each agent reads its own folder.
3. **Overlapping design skills** (Impeccable and Taste Skill both installed, or another "frontend design" or "UI taste" skill): explain that two design authorities produce flip-flopping UI. Recommend keeping Impeccable and disabling the other for this project (rename its folder or uninstall it). Ask before removing anything, because it's the user's machine.
4. **Other admin-panel or full-stack builder skills** (for example "admin-panel", "saas-builder", "dashboard-design"): within a Nodmin project, Nodmin owns the plan, structure and security rules. Dashboard-design skills can still help with KPI tiles and charts in Phase 3 if they don't contradict `admin-panel.md`. Tell the user which wins and why.
5. **Older or duplicate copies of Nodmin itself:** compare versions. Offer to replace the older one so the agents don't load two different Nodmins.

## Who wins what

| Job | Winner | Others |
| --- | --- | --- |
| System plan, folder structure, data model, phases | Nodmin | — |
| Security, permissions, money handling | Nodmin safety rules (never overridden) | — |
| Visual direction, layout, typography, colour, critique | Impeccable | Taste Skill only if Impeccable is absent |
| Motion, easing, durations, gestures, interaction feel | Emil's skills | Impeccable's animate command defers to Emil's rules when both are present |
| UI library choice | Emil's `pick-ui-library` (base-ui, cmdk, Sonner, Virtuoso, recharts…) | Keep what the project already uses |
| Codebase understanding | Graphify when a graph exists | Manual reading otherwise |

When Impeccable sets up design context (its `/impeccable init`, or the equivalent in other agents), it writes design files such as `DESIGN.md` / `PRODUCT.md`. Nodmin treats those as the design source of truth for Phases 3, 6 and 7, and records in `decisions.md` that they exist.

## Manual check (if scripts can't run)

Look for folders named `impeccable`, `graphify`, `emil-design-eng`, `taste-skill` (or `taste`) and `nodmin` in these locations:
- `~/.claude/skills`, `~/.agents/skills`, `~/.codex/skills`, `~/.cursor/skills`, `~/.gemini/skills`, `~/.config/opencode/skills`, `~/.pi/agent/skills`, `~/.hermes/skills`, `~/.grok/skills`, `~/.kimi/skills`, `~/.openclaw/skills`, `~/.copilot/skills`
- the project's own `.claude/skills`, `.agents/skills`, `.cursor/skills`, `.gemini/skills`, `.github/skills`, `.opencode/skills`
- Claude Code plugins under `~/.claude/plugins`
