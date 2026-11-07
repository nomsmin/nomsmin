---
name: nodmin
description: Plans and builds a complete, secure web system (Next.js front end, Postgres database, back end, and a full admin panel with roles, moderator permissions, 2FA and audit logs), one tested phase at a time with security built in from the start. Use this skill whenever someone wants to build an online store, SaaS, booking site, course platform, membership site, or any site that needs an admin panel, dashboard, back office, CMS, user management, roles and permissions, orders or payments, even if they only say "make me a website where I can manage my products/orders/users". Also use it to add an admin panel to an existing project, to audit an existing site against a full-system checklist (gap report), or to continue any project that has a docs/nodmin/ folder.
license: MIT
metadata:
  version: "0.3.0"
  author: Noman Sadi
  homepage: https://github.com/NomanSadi/nodmin
---

# Nodmin

Nodmin turns "I want a website where I can manage X" into a real system: a Next.js storefront or app, a Postgres database, a back end, and an admin panel with proper roles, permissions and audit logs. It works one phase at a time, and every phase ends working, tested and committed.

The people using this are often vibe coders and designers, not backend engineers. Explain each decision in one plain sentence, avoid jargon walls, and never assume they know what a migration or a webhook is. When they need to do something only they can do (create a Stripe account, paste a key, type a slash command), tell them exactly what to type or click.

## Project memory

Everything Nodmin decides lives in the user's project under `docs/nodmin/`, so any agent (or a new session) can pick up where the last one stopped:

| File | Holds |
| --- | --- |
| `decisions.md` | Setup answers, stack choices, accepted risks, `nodmin_version` |
| `progress.md` | Phase status, how each phase was tested, what's next, open questions |
| `data-model.md` | Tables, relations and a Mermaid ER diagram |
| `blueprint.json` | The site's wiring map: every page, section, action, permission, table, event and what happens next, with the phase and file each one belongs to |
| `blueprint.html` | The same map as an interactive picture anyone can read (site map, connections graph, build plan). Generated, never hand-edited |
| `blueprint.md` | Readable version of the map. Graphify ingests it, so the plan and the code end up in one graph |
| `gap-report.md` | Existing projects only: what exists vs what Nodmin expects |
| `security-report.md` | Findings and fixes from the launch check |
| `admin-manual.md` | Plain-language handover manual for the site owner |

**On every start, look for `docs/nodmin/progress.md` first.** If it exists, read it with `decisions.md` and resume at the current phase. Don't re-ask setup questions that already have answers.

## Step 1: Detect the situation

Run both scripts from this skill's folder (Node 18+, no dependencies). If the agent can't run scripts, do the same checks by hand as described in the matching reference file.

```bash
node <this-skill-dir>/scripts/scan-project.mjs <project-dir>
node <this-skill-dir>/scripts/check-companions.mjs <project-dir>
```

- **scan-project** reports the framework, auth, ORM, database, user tables, admin routes, payment libraries and red flags. If it finds an existing app, you're in **existing-project mode**: read `references/existing-project.md` before doing anything else. Its core rule is to stop and ask, never merge: two auth systems or two user tables is the classic disaster.
- **check-companions** finds which companion skills are installed across every agent's skill folders (Claude Code, Codex, Cursor, Gemini CLI, OpenCode, Pi, Hermes, Grok, Kimi, OpenClaw, Copilot), flags overlaps, and says what to install, skip or replace. Read `references/companion-skills.md` to act on the result. Missing companions are a recommendation, never a blocker.

## Step 2: Setup questions

Ask them all in **one message**, numbered, each with a default in brackets, so the user can answer only what matters and say "defaults for the rest". Skip anything they already told you. If they're unavailable or say "you decide", take the defaults and mark each one `(assumed)` in `decisions.md` so it's easy to revisit.

1. **What is the site, and who is it for?** One sentence.
2. **What does it sell?** Physical goods, digital downloads, services, subscriptions, bookings, course enrolment, or nothing (content only). Pick one or more. Only the chosen product modules get built.
3. **Where are the customers?** This sets currency, languages, timezone, and whether GDPR tools are core. [inferred from the answer to 1]
4. **How will you get paid?** [Stripe. In Bangladesh: SSLCommerz or bKash, plus cash on delivery]
5. **Which optional add-ons do you want now?** Show the short list from `references/addons.md`. [none now; add them in Phase 9]
6. **Where will it run?** [Vercel plus a managed Postgres such as Neon or Supabase]
7. **Do you have a brand, and light, dark or both?** Logo, colours, fonts, or a design system. [no brand yet: a neutral theme until Phase 3 sets a direction; light and dark that follow the visitor's device]
8. **Who is the first super admin**, and roughly how many admins and moderators will there be? [the user's own email; 1 admin, 0 to 3 moderators]
9. **How big in year one?** Products, orders per day, visitors per month. [under 1,000 products, under 100 orders a day]

Add a site-specific question only when its answer changes what gets built (for example "COD for all of Bangladesh or Dhaka only?"), and keep the whole list short enough to answer in a minute.

Save the answers to `docs/nodmin/decisions.md` using `assets/decisions-template.md`, including `nodmin_version` from this file's frontmatter.

## Step 3: Build order

One phase at a time. Load **only** the reference files listed for the phase you're in. They're long on purpose, and loading them all at once wastes the context you need for the actual build.

| # | Phase | What gets built | Read |
| --- | --- | --- | --- |
| 0 | Plan | Setup questions, decisions file, data model, **blueprint** (the visual map of every page and connection). Existing sites: Graphify scan and gap report first | `architecture.md`, `blueprint.md`, `risk-flags.md`, `existing-project.md` (existing sites) |
| 1 | Foundation | Next.js + Postgres, folders, env validation, migrations, staging deploy, error monitoring | `architecture.md`, `build-phases.md`, `brand-theme.md`, `security.md` (Secrets, Network) |
| 2 | Auth and roles | Login, admin 2FA, super admin / admin / moderator, permission checklist, server-side checks, audit log | `roles-permissions.md`, `security.md` (Auth) |
| 3 | Admin shell | Sidebar, navigation, command menu search, dashboard overview, user list and profiles, the brand applied to the theme | `admin-panel.md`, `ui-patterns.md`, `brand-theme.md` |
| 4 | Products and orders | Product core, the chosen type modules, categories, orders, customers, coupons | `products-orders.md`, `performance.md` (Back end) |
| 5 | Payments | Gateways, idempotent webhooks, refunds, invoices, event system | `payments-events.md`, `risk-flags.md` (2, 3) |
| 6 | Website content | Components, page composer, menus, branding editor with contrast check, drafts, revision history | `content.md`, `ui-patterns.md`, `brand-theme.md` |
| 7 | Customer side | Account area, branded emails and icons, legal pages, SEO, accessibility pass | `customer-side.md`, `brand-theme.md`, `performance.md` (Front end) |
| 8 | Launch check | Security checklist, performance budgets, contrast in both themes, backups, admin manual | `launch-check.md`, `security.md`, `performance.md` |
| 9 | Add-ons | Only the optional modules the site needs, one at a time | `addons.md` |

All reference files are in `references/`. `build-phases.md` has each phase's task list and its definition of done.

### The phase loop

1. **Open the phase.** Read its reference files and run `node <this-skill-dir>/scripts/blueprint.mjs slice <project-dir> --phase N`. That's the exact list of pages, actions, permissions and tables this phase builds, with their file paths and every connection to earlier phases. Tell the user what you'll build in 3 to 6 plain bullets, then wait for a go-ahead unless they've told you to run on your own.
2. **Build it.** Build to the slice and its file paths. If reality differs from the map, update `blueprint.json` first, then the code. Reuse what exists, write reusable components, and keep money, permissions and data access on the server.
3. **Prove it works.** Typecheck, lint, run the tests (unit tests for permission and pricing logic, end-to-end tests for the main flows), then run the app and look at it in a browser if you can. A phase whose tests fail isn't finished.
4. **Record it.** Run `blueprint.mjs check <project-dir> --update` (it marks what's built, and flags staff actions whose file never checks their permission and pages missing from the map). Mark tested items `tested`, then `blueprint.mjs render`. Update `progress.md` with what was done, how it was tested, what's next and any open questions. Then commit: `nodmin: phase N - <name>`.
5. **Hand back.** Summarise in a few lines, flag anything the user must do themselves, and stop. The next phase starts on their word.

## Safety rules

These hold in every phase, and no companion skill or style preference overrides them. If the user asks to break one, explain the risk in one sentence and offer the safe alternative. If they still want it, record it under **Accepted risks** in `decisions.md`.

1. **Every permission is checked on the server.** That means every server action, route handler and data query. Hiding a button is cosmetic. Global search, CSV export, the activity graph and bulk actions get checked too, because they're where leaks happen. Next.js middleware (or `proxy.ts`) alone is not an auth layer.
2. **One auth system, one user table.** In an existing project, never add a second one. Stop and ask.
3. **The server decides money.** Prices, discounts, tax and totals are computed on the server from the database, never trusted from the browser. Payment webhooks are signature-verified and idempotent (a unique key per provider event), so a retried webhook can't double-charge or double-grant.
4. **Secrets stay secret.** API keys never reach the browser (only `NEXT_PUBLIC_` values are public). Env vars are validated at boot, `.env*` files are git-ignored, and integration keys are stored encrypted and never shown in full again.
5. **Admin power is accountable.** Admin accounts need 2FA. Every admin action writes an audit log entry. Impersonation ("log in as user") is super-admin only, time-limited, logged and shown with a visible banner. Promotions are suggested, never automatic.
6. **Bulk changes are previewable and undoable.** Copy-as-rule, bulk ban and bulk role changes show a preview of exactly who's affected, and support undo. Deletes are soft deletes with a trash bin.
7. **Privacy before tracking.** Analytics, session replay and chat widgets load only after cookie consent and after the page is interactive. Replays mask passwords and payment fields.
8. **Time is stored in UTC.** Show it in the site's timezone, so the dashboard's "today" matches the owner's today.
9. **Migrations are reversible and backed up.** Take a backup before a risky migration. Never drop or rename a column holding live data without a migration plan the user has approved.
10. **Phases end green.** Don't start the next phase on failing tests or a broken build. An unanswered question blocks only the work that depends on its answer: keep building what doesn't.

## When guidance conflicts

1. **The safety rules** are the floor. Only an explicitly accepted risk moves them.
2. **The user's decisions** in `decisions.md`.
3. **Nodmin's stack and structure defaults** in `architecture.md`.
4. **Impeccable** for visual design direction, layout, typography, colour, critique and polish.
5. **Emil Kowalski's skills** for motion, interaction feel and library picks.
6. Anything else installed.

If two installed skills fight over the same job (for example Impeccable and Taste Skill), `references/companion-skills.md` says which one wins.

## Working in any agent

Nodmin is a plain Agent Skills folder, so it runs in Claude Code, Codex, Cursor, Gemini CLI, OpenCode, Pi, Hermes, Grok Build, Kimi Code, OpenClaw and Copilot.

- **Paths:** every path in this skill is relative to this skill's folder. Every project file goes under the user's project directory.
- **Scripts** need only Node 18+, which a Next.js project needs anyway. If scripts can't run, follow the manual steps in the reference files.
- **Asking questions:** use the agent's question tool if it has one, otherwise ask in a normal message.
- **Companion skills** are invoked differently per agent (`/impeccable` in Claude Code, `$impeccable` in Codex, or by name). If you can't invoke one, read its `SKILL.md` and follow it.
- **Parallel work:** if the agent supports subagents, independent checks inside a phase (the security review, the performance audit) can run in parallel. Otherwise run them in sequence.
- **Browser checks:** if the agent can drive a browser, look at each screen you built. If it can't, say so in the summary and list what the user should click through.

## Versions and updates

This skill's version is in its frontmatter (`metadata.version`), and the project records the version it was built with as `nodmin_version` in `decisions.md`. If the skill is newer than the project, read `CHANGELOG.md` in this folder. Offer only the changes marked *applies to existing sites*, one at a time, and never silently restructure a finished phase. After the user agrees, update `nodmin_version`.
