# Nomsmin changelog

Versions follow semver. Sites record the version they were built with as `nomsmin_version` in `docs/nomsmin/decisions.md`. When the skill is newer than a site, only entries marked **applies to existing sites** are offered to that site, one at a time, with the user's OK.

## Unreleased
- **Installer offers companion skills:** after installing Nomsmin, `install.mjs` (and `npx nomsmin`) asks once whether to install the recommended companions, ticking the safe, non-overlapping set (Impeccable, Emil Kowalski skills, Ponytail, REA) and offering Stageshow, Graphify and UI UX Pro Max unticked. `--with-companions`, `--with-companions=<ids>` and `--no-companions` for scripts. Never installs without a yes or a flag; a failed companion is reported and skipped, and Nomsmin's own install still succeeds. *Applies to existing sites:* no (installer only).
- **Calmer visual map:** the rendered blueprint map now uses white rounded cards with a title and one muted detail line, small status pills, thin grey connectors with port dots, the blue accent only on the selected path, one sans family (Inter) for labels, and a dark pill for the active tab. Text widths are measured in the browser, so counts no longer run into labels. *Applies to existing sites:* yes, re-render to pick it up.
- **Fit to view:** the map and flow open fitted inside the visible area, refit when the canvas resizes or web fonts load, and never push the first column off screen.

## 0.8.0 (2026-12-11)
- **Find, fix and retest:** the Phase 8 security pass no longer stops at a list of problems. For every critical and high finding the agent writes a failing test, makes a small fix in its own commit, then reruns that test and the whole suite, repeating until nothing critical or high is open (at most three tries per finding before asking). Fixes that change owner-chosen behaviour need the user's OK, and anything only the user can do (rotating a leaked key at the provider, 2FA on their accounts, DNS records) stays a clear manual step until they confirm it (`security.md`, `launch-check.md`). *Applies to existing sites:* yes. Offer to rerun the launch check with the loop.
- **Plain-language security report:** `security-report.md` now opens with a summary a non-coder can read, a score out of 100 with a Green, Amber or Red light and a verdict, and a checklist of "Things only you can do", followed by the technical findings table with retest results. New template: `assets/security-report-template.md`. *Applies to existing sites:* yes. Offer to rewrite the existing report in the new format.
- **Built-in motion defaults:** `ui-patterns.md` now gives concrete durations, easing curves and springs for hover, press, enter and exit, toasts, sheets and drawers, view transitions, lists and skeletons, used when Emil Kowalski's skills aren't installed, plus full `prefers-reduced-motion` support (no movement, still feedback). `theme.css` gains the matching motion tokens (`brand-theme.md`). *Applies to existing sites:* yes. Offer the motion tokens and the reduced-motion pass.
- **Card component spec:** `ui-patterns.md` defines one `Card` component: anatomy, variants (product, stat, list, empty), states (loading skeleton, hover, focus, pressed, selected, disabled, error) and accessibility (stretched-link pattern, list semantics, labels, prices for screen readers). *Applies to existing sites:* yes. Offer a card pass on the storefront grid and the dashboard.
- **Evals:** the `new-store-plan` graders now read the plan files (`decisions.md`, `data-model.md`) instead of the run trace, which the judge only sees in truncated form, and the blueprint check is split into a deterministic "validate was run" check and a "blueprint.html exists" check.

## 0.7.0 (2026-12-09)
- **Redesigned blueprint workspace:** a clean mind map with pill-shaped nodes on a pan-and-zoom canvas (drag, scroll or pinch, fit to screen), a progress ring and done/total count on every branch, branches that fold, a collapsible **Outline** panel (left) with per-section progress bars and a collapsible **Details** panel (right); `[` and `]` toggle them. Views: Map, Flow, Build plan, Security. *Applies to existing sites:* yes (re-render).
- **Security tab:** a readiness score from the blueprint and the attack-suite results, every check in plain words, and the full results list.
- **Security certificate:** `blueprint.mjs certify` issues a 90-day certificate (`certificate.json`, `certificate.html`, `security-badge.svg`) only when every required test passed and nothing high or critical fails; `--verify` checks its fingerprint and expiry. Clearly worded as an automated checklist, not an audit. `blueprint.mjs tests` now gives each required test an id. *Applies to existing sites:* yes.

## 0.6.0 (2026-12-09)
- **Renamed from Nodmin to Nomsmin.** The skill, command (`/nomsmin`, `$nomsmin`), project folder (`docs/nomsmin/`), repo (github.com/nomsmin/nomsmin) and npm package (`npx nomsmin`) all use the new name. The scripts still read `docs/nodmin/` in older projects, the installer removes old `nodmin` copies, and the companion check flags them. *Applies to existing sites:* yes. Offer to rename `docs/nodmin/` to `docs/nomsmin/` and `nodmin_version` to `nomsmin_version`; nothing else changes.

## 0.5.1 (2026-11-14)
- **Stageshow** (github.com/benjitaylor/skills) joins the recommended companions: faux product UI and animated cursor demos for the marketing site, docs and investor demos (Phases 6 and 9). `check-companions.mjs` reports it as missing with its install command; it never overrides Impeccable for the real product's design. *Applies to existing sites:* yes (companion only, nothing to migrate).

## 0.5.0 (2026-11-07)
- **SaaS pack** (`packs/saas.md`): the big gap for software products — organizations/workspaces, team invites and seat billing, plans with server-enforced entitlements, usage metering, trials and dunning, the product app shell (distinct from storefront and back-office), self-serve onboarding, and a two-layer role model (your staff vs customer members). Built on multi-tenant mode. *Applies to existing sites:* yes.
- **Planning review:** if the Elephant-Goldfish Model (EGM) or a goldfish review skill is installed, Nomsmin runs a fresh-context review of the blueprint before building (`blueprint.md`).
- **Rebuild capture:** `site-rebuild.md` now uses REA (reverse-engineer-anything) and Scrapling as optional capture helpers for the user's own/authorized sites, kept out of the zero-dependency scripts.
- Companion guidance for Ponytail (write-less-code), REA, and UI UX Pro Max (design; precedence: Impeccable stays the authority unless the user switches).

## 0.4.0 (2026-11-07)
- **Start flow:** the first question is now how to start — from scratch, rebuild an existing site, add to a current project, or a quick demo (`start_mode` in decisions.md).
- **Domain packs** (`packs.md` + `packs/`): ready-made packs for gym, salon/spa, clinic, coaching/school, restaurant and real estate, each adding that industry's tables, features, roles, risks, demo data and blueprint starter; plus a template to write a pack for any other industry. Setup question 2 now asks the business type. *Applies to existing sites:* yes (add a pack to an existing Nomsmin project).
- **Demo mode** (`demo-mode.md`): a convincing clickable system in hours (seeded data, role switcher, fake checkout, behind a password), built so it upgrades into the real system without a rewrite.
- **Multi-client platforms** (`multi-tenant.md`): tenant isolation (tenant_id + data-access filter + Postgres RLS), per-tenant branding and domains, tenant billing, and the cross-tenant test suite. New risk flag 11.
- **Rebuild mode** (`site-rebuild.md` + `scripts/pixel-diff.mjs`): recapture a site the user owns across breakpoints, rebuild it on the full Nomsmin system, and measure closeness with a dependency-free pixel-diff. New risk flag 12.
- **Attack and API test suite** (`attack-tests.md` + `blueprint.mjs tests`): generates an authz/IDOR/injection/payments/API checklist from the blueprint for Phase 8, ending in a SHIP / DO-NOT-SHIP verdict.
- Companion guidance for installing selected **ECC (Everything Claude Code)** skills per phase, without its conflicting hooks and rules.

## 0.3.1 (2026-11-07)
- `blueprint.mjs render --html-file <path>` writes only the visual map to an exact path (used for the live demo on GitHub Pages).
- Rendered blueprint pages no longer include a hosting-specific meta tag.

## 0.3.0 (2026-11-07)
- **Brand and theme system** (`references/brand-theme.md`): one theme file (`src/styles/theme.css`) holds every colour, font, radius, space and motion token for light and dark; nothing else may contain a raw colour (CI check). Setup question 7 now asks about light/dark. Phase 1 creates the theme, Phase 3 fills it from the brand kit or Impeccable's `DESIGN.md`, Phase 6 adds a branding editor with live preview and a server-side contrast gate, Phase 7 brands emails, icons, social images and invoices, and Phase 8 checks contrast in both themes. The admin uses a neutral base with the brand as accent, and each staff member can switch light or dark. *Applies to existing sites:* yes. Offer the theme file and contrast pass; the branding editor is a separate step.
- Blueprint: an optional `brand` object shows the palette and fonts at the top of `blueprint.html`, and `validate` warns when a colour pair fails WCAG AA contrast.

## 0.2.0 (2026-11-07)
- **Blueprint: the visual map of the whole site.** Phase 0 now draws `docs/nomsmin/blueprint.json`: every page, section, action, permission, table, event and follow-up, with its phase and planned file. `scripts/blueprint.mjs` validates it, renders `blueprint.html` (an interactive site map, connections graph and build plan anyone can read, which works offline) and `blueprint.md` (Graphify ingests it), slices a build brief per phase, and checks the map against the code (missing permission checks, unplanned pages, built-but-missing files). *Applies to existing sites:* yes. Offer to draw a blueprint of the current site, then use slice/check from the next phase on.
- Example blueprint for a jewellery and pattern shop in `assets/blueprint-example.json`.
- An open question now blocks only the work that depends on its answer. *Applies to existing sites:* yes (behaviour only).
- `check-companions.mjs` finds the Graphify CLI in common install folders even when it isn't on PATH yet.

## 0.1.0 (2026-11-07)
- First release: setup questions, 10-phase build order (0 Plan → 9 Add-ons), safety rules, guidance precedence.
- References: architecture, build phases, roles and permissions, admin panel, products and orders, payments and events, content, customer side, UI patterns, performance, security, risk flags, existing-project mode, companion skills, add-ons, launch check.
- Scripts: `scan-project.mjs` (stack, user tables, conflicts, red flags) and `check-companions.mjs` (companion skills across 11 agents).
- Templates: decisions, progress, gap report, admin manual.
- Works in any Agent Skills-compatible agent (Claude Code, Codex, Cursor, Gemini CLI, OpenCode, Pi, Hermes, Grok Build, Kimi Code, OpenClaw, Copilot).
