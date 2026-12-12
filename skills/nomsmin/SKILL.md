---
name: nomsmin
description: Plans and builds a complete, secure web system (Next.js front end, Postgres database, back end, and a full admin panel with roles, moderator permissions, 2FA and audit logs), one tested phase at a time with security built in from the start. Use this skill whenever someone wants to build an online store, SaaS, booking site, course platform, membership site, or any site that needs an admin panel, dashboard, back office, CMS, user management, roles and permissions, orders or payments, even if they only say "make me a website where I can manage my products/orders/users". Also use it to add an admin panel to an existing project, to audit an existing site against a full-system checklist (gap report), or to continue any project that has a docs/nomsmin/ folder. Skip for static landing pages with no backend, pure UI mockups, CLI tools, or libraries.
license: MIT
metadata:
  version: "0.9.0"
  author: Noman Sadi
  homepage: https://github.com/nomsmin/nomsmin
---

# Nomsmin

Nomsmin turns "I want a website where I can manage X" into a real system: a Next.js storefront or app, a Postgres database, a back end, and an admin panel with proper roles, permissions and audit logs. It works one phase at a time, and every phase ends working, tested and committed.

The people using this are often vibe coders and designers, not backend engineers. Explain each decision in one plain sentence, avoid jargon walls, and never assume they know what a migration or a webhook is. When they need to do something only they can do (create a Stripe account, paste a key, type a slash command), tell them exactly what to type or click.

## Project memory

Everything Nomsmin decides lives in the user's project under `docs/nomsmin/`, so any agent (or a new session) can pick up where the last one stopped:

| File | Holds |
| --- | --- |
| `decisions.md` | Setup answers, stack choices, accepted risks, `nomsmin_version` |
| `progress.md` | Phase status, how each phase was tested, what's next, open questions |
| `data-model.md` | Tables, relations and a Mermaid ER diagram |
| `blueprint.json` | The site's wiring map: every page, section, action, permission, table, event and what happens next, with the phase and file each one belongs to |
| `blueprint.html` | The same map as an interactive picture anyone can read (site map, connections graph, **Brand** studio for logos/colours/fonts/type scale, build plan and security tab). Generated, never hand-edited |
| `blueprint.md` | Readable version of the map. Graphify ingests it, so the plan and the code end up in one graph |
| `gap-report.md` | Existing projects only: what exists vs what Nomsmin expects |
| `security-report.md` | A plain-language summary with a security score, then the findings, fixes, retests and steps only the user can do (`assets/security-report-template.md`) |
| `admin-manual.md` | Plain-language handover manual for the site owner |

**On every start, look for `docs/nomsmin/progress.md` first** (or `docs/nodmin/` in projects started when this skill was called Nodmin; offer to rename the folder to `docs/nomsmin/` and `nodmin_version` to `nomsmin_version`). If it exists, read it with `decisions.md` and resume at the current phase. Don't re-ask setup questions that already have answers.

## Step 1: Detect the situation, then ask the first question

Run both scripts from this skill's folder (Node 18+, no dependencies). If the agent can't run scripts, do the same checks by hand as described in the matching reference file.

```bash
node <this-skill-dir>/scripts/scan-project.mjs <project-dir>
node <this-skill-dir>/scripts/check-companions.mjs <project-dir>
```

- **scan-project** reports the framework, auth, ORM, database, user tables, admin routes, payment libraries and red flags.
- **check-companions** finds which companion skills are installed across every agent's skill folders (Claude Code, Codex, Cursor, Gemini CLI, OpenCode, Pi, Hermes, Grok, Kimi, OpenClaw, Copilot), flags overlaps, and says what to install, skip or replace. Read `references/companion-skills.md` to act on the result. Missing companions are a recommendation, never a blocker.

Then ask **the first question before anything else: how should we start?**

| Start | When | Read |
| --- | --- | --- |
| **From scratch** | A brand-new site | continue to Step 2 |
| **Rebuild my existing site** | The user wants their current site's look recreated on a proper system (needs a URL or export; the site must be theirs or a client's, with permission) | `site-rebuild.md` first, then Step 2 |
| **Add to a project I already have** | scan-project found an existing app | `existing-project.md` first (stop and ask, never merge: two auth systems or two user tables is the classic disaster), then Step 2 |
| **A quick demo** | Something to show a client or test an idea, not a live site | `demo-mode.md`, then a short Step 2 |

Record the choice as `start_mode` in `decisions.md`. Rebuild and demo still go through the setup questions and the blueprint; they change how the build runs, not whether it's planned.

## Step 2: Setup questions

Ask them all in **one message**, numbered, each with a default in brackets, so the user can answer only what matters and say "defaults for the rest". Skip anything they already told you. If they're unavailable or say "you decide", take the defaults and mark each one `(assumed)` in `decisions.md` so it's easy to revisit.

1. **What is the site, and who is it for?** One sentence.
2. **What kind of business is it?** Gym, salon or spa, clinic, coaching centre or school, restaurant, real estate, online shop, SaaS, or something else. If a `references/packs/` pack fits, load it: it adds that industry's tables, features, roles, risks and demo data. No pack? `packs.md` shows how to write one for this site in a few minutes. [inferred from question 1]
3. **What does it sell or manage?** Physical goods, digital downloads, services, subscriptions, bookings, course enrolment, or content only. Pick one or more; only the chosen modules get built. (The pack usually answers this.)
4. **One site, or one platform for many clients?** One site is the default. A platform that many businesses log into, each with its own data and branding, is multi-tenant (`multi-tenant.md`); start there only if several clients want the same product. [one site]
5. **Where are the customers?** Sets currency, languages, timezone, and whether GDPR tools are core. [inferred from question 1]
6. **How will you get paid?** [Stripe. In Bangladesh: SSLCommerz or bKash, plus cash on delivery]
7. **Which optional add-ons do you want now?** Show the short list from `references/addons.md`. [none now; add them in Phase 9]
8. **Where will it run?** [Vercel plus a managed Postgres such as Neon or Supabase]
9. **Do you have a brand, and light, dark or both?** Logo (light/dark/favicon), colours, fonts and type scale (headings, body 1, body 2, paragraph), or a design system. [no brand yet: a neutral theme editable in the Blueprint's **Brand** tab; light and dark that follow the visitor's device]
10. **Who is the first super admin**, and roughly how many admins and moderators will there be? [the user's own email; 1 admin, 0 to 3 moderators]
11. **How big in year one?** Products, orders per day, visitors per month. [under 1,000 products, under 100 orders a day]

Add a site-specific question only when its answer changes what gets built (for example "COD for all of Bangladesh or Dhaka only?"), and keep the whole list short enough to answer in a minute.

Save the answers to `docs/nomsmin/decisions.md` using `assets/decisions-template.md`, including `nomsmin_version` from this file's frontmatter.

## Step 3: Build order

One phase at a time. Load **only** the reference files listed for the phase you're in. They're long on purpose, and loading them all at once wastes the context you need for the actual build.

| # | Phase | What gets built | Read |
| --- | --- | --- | --- |
| 0 | Plan | Setup questions, the industry **pack**, decisions file, data model, **blueprint** (visual map + Brand studio for logos, colours, fonts & type scale). Rebuild: capture the reference first. Existing sites: Graphify scan and gap report first | `architecture.md`, `blueprint.md`, `brand-theme.md`, `packs.md` + the chosen `packs/<name>.md`, `risk-flags.md`; plus `site-rebuild.md`, `design-reference.md`, `existing-project.md` or `multi-tenant.md` by start mode |
| 1 | Foundation | Next.js + Postgres, local Docker stack, folders, env validation, migrations, generated `theme.css`, error boundaries & action result contract, staging deploy, error monitoring | `architecture.md`, `build-phases.md`, `brand-theme.md`, `forms-errors-media.md`, `deployment-ops.md`, `security.md` (Secrets, Network); `multi-tenant.md` (platform) |
| 2 | Auth and roles | Login, admin 2FA, super admin / admin / moderator (plus the pack's roles), permission checklist, server-side checks, audit log | `roles-permissions.md`, the pack, `security.md` (Auth) |
| 3 | Admin shell | Sidebar, navigation, command menu search, dashboard overview, user list and profiles, the pack's admin sections, the brand applied to the theme | `admin-panel.md`, `ui-patterns.md`, `brand-theme.md`, `forms-errors-media.md`, the pack |
| 4 | Core features | Product/booking/subscription modules and the pack's own tables and features, categories, orders, customers, coupons, presigned uploads | `products-orders.md`, `forms-errors-media.md`, the pack, `performance.md` (Back end) |
| 5 | Payments | Gateways, idempotent webhooks, refunds, invoices, event system | `payments-events.md`, `deployment-ops.md` (Jobs), `risk-flags.md` (2, 3) |
| 6 | Website content | Components, page composer, menus, media library, branding editor with contrast check, drafts, revision history. Rebuild: the captured pages become editable components | `content.md`, `ui-patterns.md`, `brand-theme.md`, `forms-errors-media.md`; `site-rebuild.md` (rebuild) |
| 7 | Customer side | Account area, branded emails and icons, legal pages, SEO, accessibility pass | `customer-side.md`, `brand-theme.md`, `performance.md` (Front end), `ui-patterns.md` (Reduced motion) |
| 8 | Launch and attack check | Security checklist, the attack and API test suite, fixing and retesting every high and critical finding, the security report and certificate, performance budgets, contrast in both themes, backups, domain cutover & rollback runbook, admin manual | `launch-check.md`, `attack-tests.md`, `security.md`, `performance.md`, `deployment-ops.md` |
| 9 | Add-ons | Only the optional modules the site needs (including the pack's nice-to-haves), one at a time | `addons.md`, the pack |

All reference files are in `references/` (packs in `references/packs/`). `build-phases.md` has each phase's task list and its definition of done. **Demo mode** (`demo-mode.md`) replaces phases 1 to 9 with one fast demo build.

### The phase loop

1. **Open the phase.** Read its reference files and run `node <this-skill-dir>/scripts/blueprint.mjs slice <project-dir> --phase N`. That's the exact list of pages, actions, permissions and tables this phase builds, with their file paths and every connection to earlier phases. Tell the user what you'll build in 3 to 6 plain bullets, then wait for a go-ahead unless they've told you to run on your own.
2. **Build it.** Build to the slice and its file paths. If reality differs from the map, update `blueprint.json` first, then the code. Reuse what exists, write reusable components, and keep money, permissions and data access on the server.
3. **Prove it works.** Typecheck, lint, run the tests (unit tests for permission and pricing logic, end-to-end tests for the main flows), then run the app and look at it in a browser if you can. A phase whose tests fail isn't finished. In a rebuild, also run `scripts/pixel-diff.mjs` on the pages this phase built against their reference screenshots. In Phase 8, run `blueprint.mjs tests <project-dir>` to generate the attack-and-API checklist, then write and run those tests, fix every high and critical finding and retest it (`security.md`, Find, fix and retest), record the results in `security-results.json`, and run `blueprint.mjs certify` (`attack-tests.md`).
4. **Record it.** Run `blueprint.mjs check <project-dir> --update` (it marks what's built, and flags staff actions whose file never checks their permission and pages missing from the map). Mark tested items `tested`, then `blueprint.mjs render`. Update `progress.md` with what was done, how it was tested, what's next and any open questions. Then commit: `nomsmin: phase N - <name>`.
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
3. **Nomsmin's stack and structure defaults** in `architecture.md`.
4. **Impeccable** for visual design direction, layout, typography, colour, critique and polish.
5. **Emil Kowalski's skills** for motion, interaction feel and library picks. Without them, use the motion defaults in `ui-patterns.md`.
6. Anything else installed.

If two installed skills fight over the same job (for example Impeccable and Taste Skill), `references/companion-skills.md` says which one wins.

## Working in any agent

Nomsmin is a plain Agent Skills folder, so it runs in Claude Code, Codex, Cursor, Gemini CLI, OpenCode, Pi, Hermes, Grok Build, Kimi Code, OpenClaw and Copilot.

- **Paths:** every path in this skill is relative to this skill's folder. Every project file goes under the user's project directory.
- **Scripts** need only Node 18+, which a Next.js project needs anyway. If scripts can't run, follow the manual steps in the reference files.
- **Asking questions:** use the agent's question tool if it has one, otherwise ask in a normal message.
- **Companion skills** are invoked differently per agent (`/impeccable` in Claude Code, `$impeccable` in Codex, or by name). If you can't invoke one, read its `SKILL.md` and follow it.
- **Parallel work:** if the agent supports subagents, independent checks inside a phase (the security review, the performance audit) can run in parallel. Otherwise run them in sequence.
- **Browser checks:** if the agent can drive a browser, look at each screen you built. If it can't, say so in the summary and list what the user should click through.

## Versions and updates

This skill's version is in its frontmatter (`metadata.version`), and the project records the version it was built with as `nomsmin_version` in `decisions.md`. If the skill is newer than the project, read `CHANGELOG.md` in this folder. Offer only the changes marked *applies to existing sites*, one at a time, and never silently restructure a finished phase. After the user agrees, update `nomsmin_version`.
