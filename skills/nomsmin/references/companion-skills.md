# Companion skills

Read in Phase 0 after running `scripts/check-companions.mjs`, and again in Phase 3 before design work.

Nomsmin plans and builds the system. Companion skills make specific parts better. They're recommendations, never requirements: Nomsmin works without them, just with less design polish and without the codebase graph.

## The recommended set

| Skill | Source | Role in a Nomsmin build | Install |
| --- | --- | --- | --- |
| **Impeccable** | github.com/pbakaus/impeccable | Main UI skill: design direction, polish, critique, audit, anti-AI-slop. Owns visual design | `npx impeccable install` |
| **Emil Kowalski skills** | github.com/emilkowalski/skills | Motion, interaction details, library picks, mobile feel, break-ui stress tests | `npx skills add emilkowalski/skills` |
| **Stageshow** | github.com/benjitaylor/skills | Product shots for marketing: believable faux product UI and short animated demos with a cursor (browser, app and phone frames, dashboards, bento grids). Use in Phase 6 (website content) and Phase 9 (demo, investor deck) | `npx skills add benjitaylor/skills -s stageshow` |
| **Graphify** | github.com/Graphify-Labs/graphify | Turns the codebase, schemas and docs into a searchable knowledge graph; essential in existing-project mode | `uv tool install graphifyy && graphify install` (or `pipx` / `pip`) |
| **Skill Creator** | github.com/anthropics/skills | Only for improving Nomsmin itself, not needed to build sites | Plugin or `npx skills add anthropics/skills` |
| Taste Skill | github.com/leonxlnx/taste-skill | **Backup only.** Overlaps Impeccable. Use only if Impeccable is removed | — |
| UI UX Pro Max | github.com/nextlevelbuilder/ui-ux-pro-max-skill | Alternative design library (styles, palettes, fonts, UX rules). **Overlaps Impeccable**: pick one authority, don't run both. No longer offered by the installer | `npx skills add nextlevelbuilder/ui-ux-pro-max-skill -s ui-ux-pro-max` (only to replace Impeccable) |
| Ponytail | github.com/DietrichGebert/ponytail | "Write less code" discipline; reinforces Nomsmin's reuse rule. Safe to run alongside | `npx skills add DietrichGebert/ponytail -s ponytail ponytail-review` |
| EGM (Elephant-Goldfish) | Elephant-Goldfish plugin | Fresh-context review of a plan before coding; Nomsmin uses it on the blueprint when present | Install from the EGM plugin marketplace / repository in your agent |
| REA (Reverse Engineer Anything) | github.com/morluto/rea | Reconstructs a built site; powers rebuild mode for the user's own/authorized sites | `npx skills add morluto/rea -s reverse-engineer-anything` |

**The Nomsmin installer offers these for you.** After installing Nomsmin, `npx nomsmin` / `install.mjs` asks once and, on yes, installs the safe non-overlapping set: Impeccable, Emil Kowalski skills, Ponytail and REA, plus Graphify when `uv` is on the computer (otherwise it's shown unticked with a link to install uv). Stageshow is offered but unticked. UI UX Pro Max, Taste Skill (backups that overlap Impeccable) and EGM (own plugin marketplace) aren't offered. "Installed by default" never means required: every companion has a built-in fallback, so Nomsmin works in all 11 agents even when one fails to install. `--with-companions[=ids]` and `--no-companions` skip the question. A failed companion install never undoes Nomsmin's. So in Phase 0, check-companions may already find them; only point out what's still missing.

These install commands work across agents. Each installer detects Claude Code, Codex, Cursor, Gemini CLI and others. `npx skills add … -g -a <agent>` targets specific agents.

## Design tools that aren't skills

Some of the best design resources are libraries, sites or paid MCP servers rather than agent skills. Nomsmin points to them where they help, but never requires or bundles them:

| Tool | Free? | How Nomsmin uses it |
| --- | --- | --- |
| **Smooothy** (smooothy.federic.ooo) | Yes, MIT on npm | The default library for carousels and sliders (`motion.md`, `ui-patterns.md`). Installed in the site like any npm package |
| **maxibestof.one** | Free to browse | Palette and font-pair ideas from real sites (`design-reference.md`). Inspiration only: the owner's palette is their own |
| **Details.so** | Paid (MCP included in paid plans) | If the owner has its MCP connected, the design step can search real section examples (`design-reference.md`). Impeccable still owns direction |
| **Annnimate** (GSAP animations) | Paid | Marketing pages only, if the owner already pays for it. Emil's skills and `motion.md` still set the rules |
| **Osmo** (The Vault) | Paid; its terms forbid redistribution | Same as Annnimate: members can use Vault pieces on their own marketing pages. Nomsmin never copies them in |
| **Figma MCP server** (Figma's own plugin and skills) | Needs a Full seat on a paid plan, or the Education plan; writing is a beta | Opt-in design review in Figma only (`design-review.md`). Nomsmin calls Figma's tools and follows Figma's skills for drawing; it never replaces them |

## ECC (Everything Claude Code) skills

[ECC](https://github.com/affaan-m/everything-claude-code) is a large library of agent skills. Many pair well with Nomsmin and, when installed, the agent uses them automatically during the matching phase. Nomsmin stays the authority on plan, structure and the safety rules; ECC skills do the specialised work inside a phase.

| Phase | ECC skills that help |
| --- | --- |
| 1 Foundation | `nextjs-turbopack`, `typescript-patterns`, `docker-patterns`, `deployment-patterns`, `architecture-decision-records` |
| 2 Auth and roles | `security-review`, `backend-patterns` |
| 3 Admin shell | `react-patterns`, `frontend-patterns`, `frontend-a11y`, `accessibility`, `dashboard-builder` |
| 4 Core features | `postgres-patterns`, `prisma-patterns`, `backend-patterns`, `api-design`, `redis-patterns`, `database-migrations` |
| 5 Payments | `customer-billing-ops`, `error-handling`, `contract-first` |
| 6 Content | `react-performance`, `i18n-sync`, `bengali-nlp` |
| 7 Customer side | `seo`, `email-ops`, `mailtrap-email-integration`, `frontend-a11y` |
| 8 Launch and attack check | `security-review`, `security-scan`, `browser-qa`, `e2e-testing`, `react-testing`, `tdd-workflow`, `verification-loop`, `production-audit` |
| 9 and demo | `ui-demo` (record a walkthrough), `market-research`, `marketing-campaign`, `content-engine` |

Do **not** install ECC's hooks, rules or its full set of 300+ skills wholesale: the hooks and rules will fight Impeccable's design hook and Nomsmin's workflow. Install only the skills you want (`npx skills add affaan-m/everything-claude-code -g -s <names>`). Skip `delivery-gate` and other Stop-hook skills, which conflict with Nomsmin's own phase gates. If two skills claim the same job (for example ECC's `taste` vs Impeccable), Impeccable wins for visual design (see the precedence table below).

## Reading the check result

`check-companions.mjs` prints JSON with `installed`, `missing`, `overlaps` and `otherAdminSkills`. Act on it like this:

1. **Missing recommended skills:** tell the user what each adds in one line, with the exact install command. Installing is the user's call. If they decline, continue and note it in `decisions.md`.
2. **Installed twice in different agent folders** (for example `~/.claude/skills/impeccable` and `~/.agents/skills/impeccable`): that's normal. Each agent reads its own folder.
3. **Overlapping design skills** (Impeccable and Taste Skill both installed, or another "frontend design" or "UI taste" skill): explain that two design authorities produce flip-flopping UI. Recommend keeping Impeccable and disabling the other for this project (rename its folder or uninstall it). Ask before removing anything, because it's the user's machine.
4. **Other admin-panel or full-stack builder skills** (for example "admin-panel", "saas-builder", "dashboard-design"): within a Nomsmin project, Nomsmin owns the plan, structure and security rules. Dashboard-design skills can still help with KPI tiles and charts in Phase 3 if they don't contradict `admin-panel.md`. Tell the user which wins and why.
5. **Older or duplicate copies of Nomsmin itself:** compare versions. Offer to replace the older one so the agents don't load two different Nomsmins.

## Phase-by-phase Skill Conductor (check before editing, never replace)

Nomsmin never replaces your companion skills. It coordinates them so the agent loads less and checks the impact of a change before making it. **Before building or modifying any feature, run the Nomsmin Brain first, then consult the active companion (with built-in zero-dependency fallbacks if a companion isn't installed):**

| Step / Phase | Check Nomsmin first | Companion to consult | Zero-dependency fallback (if uninstalled) |
| --- | --- | --- | --- |
| **Start of any session / phase** | `blueprint.mjs brief` + `context --phase N` + `slice --phase N` | **Graphify** (`GRAPH_REPORT.md` / `graphify query`) | `blueprint.mjs impact <project> <node-id>` walks the full blueprint graph directly |
| **Before editing shared code** | `blueprint.mjs impact <project> <node-id>` | **Graphify** for deep call sites | `blueprint.mjs impact` + `drift` list exact files, permissions and tests |
| **Phase 0 (Blueprint review)** | `blueprint.mjs validate` | **EGM / Goldfish** fresh-context review of `blueprint.md` | Walk the user through `blueprint.html` (Map, Flow, Brand) |
| **Phases 1–9 (Writing code)** | `blueprint.mjs scaffold` + `check` + `drift` | **Ponytail** (minimal code, zero bloat, `ponytail-review` before commit) | Follow `architecture.md` reuse & thin-page rules; `blueprint.mjs drift` enforces thin pages |
| **Phases 3, 6, 7 (UI & Brand)** | `blueprint.html` **Brand** tab + `theme-css` + `check-tokens.mjs` | **Impeccable** (visual direction, critique, anti-AI-slop) | `brand-theme.md` presets, WCAG auto-fixer and `ui-patterns.md` Card spec |
| **Phases 3, 6, 7 (Motion & Mobile)** | `theme.css` motion tokens | **Emil Kowalski skills** (`animate`, `break-ui`, `mobile-native`) | `motion.md`: three motion levels, spring presets, reduced-motion and loop rules |
| **Rebuild mode** | `scripts/pixel-diff.mjs` | **REA** (reconstruct owned/authorized sites) | Browser screenshot + computed-token capture (`site-rebuild.md`) |
| **Marketing / Demo shots** | `demo-mode.md` | **Stageshow** (faux product UI & cursor demos) | Real screenshots from seeded staging |
| **Phase 8 (Release gate)** | `blueprint.mjs scaffold-tests`, `ingest-results`, `certify`, `gate` | **Verification / Browser QA / Security Review** (ECC) | `attack-tests.md` + `security.md` find-fix-retest loop + `blueprint.mjs gate` |

## Who wins what

| Job | Winner | Others |
| --- | --- | --- |
| System plan, folder structure, data model, phases | Nomsmin | — |
| Security, permissions, money handling | Nomsmin safety rules (never overridden) | — |
| Visual direction, layout, typography, colour, critique | Impeccable | Taste Skill only if Impeccable is absent |
| Motion, easing, durations, gestures, interaction feel | Emil's skills | Impeccable's animate command defers to Emil's rules when both are present. Ready-made GSAP libraries (Annnimate, Osmo) follow Emil's rules, on marketing pages only |
| Carousels and sliders | Smooothy | CSS scroll-snap for simple rows |
| UI library choice | Emil's `pick-ui-library` (base-ui, cmdk, Sonner, Virtuoso, recharts…) | Keep what the project already uses |
| Codebase understanding | Graphify when a graph exists | Manual reading otherwise |
| Product shots and demo animations of the app (marketing site, docs, pitch) | Stageshow | Impeccable still owns the real product's visual direction; Stageshow builds the illustration of it |

When Impeccable sets up design context (its `/impeccable init`, or the equivalent in other agents), it writes design files such as `DESIGN.md` / `PRODUCT.md`. Nomsmin treats those as the design source of truth for Phases 3, 6 and 7, and records in `decisions.md` that they exist.

## Manual check (if scripts can't run)

Look for folders named `impeccable`, `graphify`, `emil-design-eng`, `taste-skill` (or `taste`) and `nomsmin` in these locations:
- `~/.claude/skills`, `~/.agents/skills`, `~/.codex/skills`, `~/.cursor/skills`, `~/.gemini/skills`, `~/.config/opencode/skills`, `~/.pi/agent/skills`, `~/.hermes/skills`, `~/.grok/skills`, `~/.kimi/skills`, `~/.openclaw/skills`, `~/.copilot/skills`
- the project's own `.claude/skills`, `.agents/skills`, `.cursor/skills`, `.gemini/skills`, `.github/skills`, `.opencode/skills`
- Claude Code plugins under `~/.claude/plugins`
