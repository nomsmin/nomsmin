# Basic build (5 phases, 0 to 4, a live screen early in Phase 1)

Read when the user picks the **Basic** level: landing pages with a small back office, portfolios, brochure and content sites, small MVPs, and anyone who wants a real, secure live website fast. It was called "Lean Launch" before; projects marked `track: lean` are Basic projects.

Nomsmin has three build levels, and each one includes everything in the level below it:

| Level | For | Phases | Motion |
| --- | --- | --- | --- |
| **Basic** (this file) | Landing pages, simple websites, small MVPs | 0 to 4 | Basic |
| **Intermediate** (`intermediate-build.md`) | Online stores, booking sites, busy content sites | 0 to 6 | Intermediate |
| **Advanced** (`build-phases.md`) | SaaS products, web apps, platforms, teams with moderators | 0 to 9 | Advanced |

Basic keeps Nomsmin's real architecture (`src/modules/`, Postgres + Drizzle, `src/styles/theme.css`, `blueprint.json`) and **all eleven safety rules in `SKILL.md`**. What it cuts is ceremony: fewer setup questions, fewer phases and fewer reference files per phase, so the agent reads less and the user sees a branded working app on `localhost:3000` early in Phase 1.

**The safety rules are not part of the trade.** Basic only postpones features (staff roles, staging, the page composer, add-ons). It never postpones a protection: the owner's admin account has 2FA, every admin action writes to the audit log, money is decided on the server, and deletes are soft from day one.

## What stays vs what waits for a higher level

| Always included in Basic (non-negotiable) | Waits for Intermediate or Advanced |
| --- | --- |
| Real Next.js App Router + Postgres + Drizzle | Staff accounts with a permission checklist (Intermediate); impersonation (Advanced) |
| One auth system, one `user` table, server-side auth checks | Staging database and CI (Intermediate); OpenTelemetry tracing and local Docker Mailpit (Advanced) |
| 2FA on the owner's admin account, and an audit log entry for every admin action | Full admin shell, orders, refunds, invoices, coupons (Intermediate) |
| Server-computed money and verified, idempotent payment webhooks | Drag-and-drop page composer and revision history (Advanced) |
| `src/env.ts` validation, `.env*` git-ignored, zero raw hex colours | Add-ons such as the chat inbox, loyalty or copy-as-rule (Advanced) |
| Soft deletes, times stored in UTC, reversible migrations and backups | Intermediate and Advanced motion (`motion.md`) |
| Branded light + dark `theme.css` from the **Brand** tab, and Basic motion from `motion.md` | |
| A tested Phase 4 security gate and the plain-language Maintenance Console | |

## Phase 0: Quick plan & brand (5 minutes)

Ask at most **5 short questions** (skip anything already answered). In "decide for me" ask them in one message; in "customize now" ask one at a time, adding the design questions from `SKILL.md` Step 2:
1. **What are you building, who is it for, and what would count as success?** (`store`, `saas`, `booking`, or `content`; the goal is one number, such as "20 enquiries a month")
2. **Where are your customers & how will they pay?** [USD + Stripe; or local currency + bKash / SSLCommerz / COD]
3. **Brand vibe & logo?** Pick a preset (`warm-craft`, `swiss-saas`, `editorial`, `clinical`, `minimal`, `bold-retail`, `dark-performance`) or paste colours/logo.
4. **Owner email** (for the first admin login).
5. **Where will it run?** [Vercel + Neon Postgres]

Generate the starter blueprint with one command instead of writing hundreds of lines of JSON by hand:

```bash
node <skill-dir>/scripts/blueprint.mjs init <project-dir> --level basic \
  --name "<Site Name>" --type store|saas|booking|content --preset swiss-saas
```

Give the short reality check from `SKILL.md` Step 2, then invent the design (`design-invention.md`: concept, `styles.mjs pick`, the hero plus one section, 3 directions in the Brand tab). Save the answers to `docs/nomsmin/decisions.md` (`track: basic`), open `docs/nomsmin/blueprint.html` so the user can tweak their logo/colours/fonts in the **Brand** tab and see the whole path in the **Roadmap** tab (`roadmap.md`: accounts in their name, content, checks, launch, upkeep), and get a quick "go". Put the goal in `blueprint.json` as `"roadmap": { "goal": "…" }`.

## Phase 1: Live branded screen on `localhost:3000`

Goal: **the user sees their real, branded site running immediately**, not two hours of invisible infra.

1. Create the Next.js App Router + TypeScript + Tailwind app (if new).
2. Run deterministic scaffolding (zero wasted tokens):
   ```bash
   node <skill-dir>/scripts/blueprint.mjs scaffold <project-dir>
   ```
   This writes `src/styles/theme.css`, `src/styles/motion.css`, the `Reveal` component, `src/lib/auth/permissions.ts`, `src/lib/maintenance/incidents.ts`, and a token-styled starter `src/app/page.tsx` whose hero already fades in.
3. Wire `src/styles/theme.css` and then `src/styles/motion.css` in `layout.tsx` (with `next-themes` + fonts), add `src/env.ts`, connect Drizzle + Postgres, and add `/api/health`.
4. Design the home page to `visual-design.md` and the chosen direction (`design-invention.md`): build the invented hero and signature moment, pick the other sections from the pattern library (never the AI template), use the `display` type role for the hero, and write the owner's real copy. Give it Basic motion (`motion.md`, Basic level): hero entrance, sections revealed on scroll with `<Reveal>`, press and hover on buttons and cards. Start the dev server, look at `http://localhost:3000` in light and dark mode, with reduced motion on and off, run the screenshot loop (`scripts/screenshot.mjs http://localhost:3000`, then fix what the ban list catches), run `check-tokens.mjs` and `blueprint.mjs check --update`, and commit: `nomsmin: lean phase 1 - live app`.

## Phase 2: Login, core feature & simple owner admin

1. Run `blueprint.mjs context <project-dir> --phase 2` and `slice --phase 2`.
2. Add Better Auth (email/password, single `user` table, `role`: `super_admin` | `customer`), `requirePermission()`, and a server-checked `/admin` layout. The owner's admin account must set up 2FA before it can open `/admin`, and every admin action writes an `audit_log` entry (`roles-permissions.md`, safety rule 5). When helpers are added later, they get 2FA too.
3. Build the core feature from the slice (products CRUD / workspace / bookings / leads) inside `src/modules/<domain>/` with shared Zod schemas and server-side checks.
4. Build a clean `/admin` dashboard (today's summary, core table, and plain-language Maintenance status). It follows **Quiet admin** in `motion.md`: press feedback and toasts, no showy movement.
5. Prove a customer calling an owner action directly gets `403`, that `/admin` refuses an owner session without 2FA, and that an admin change appears in the audit log. Then run `blueprint.mjs drift` + `check --update`, and commit.

## Phase 3: Payments, emails & live deploy

1. Run `blueprint.mjs context <project-dir> --phase 3` and `slice --phase 3`.
2. Wire checkout/billing with **server-computed totals** (minor units) and **verified, idempotent webhooks** (`webhook_event` unique key).
3. Add essential transactional emails (order/booking/welcome receipt) using the brand header.
4. Add analytics with the goal as an event, spam protection on public forms, the sitemap and metadata (`customer-side.md`: Analytics and the goal, Spam protection, Technical SEO).
5. Deploy straight to Vercel + Neon (or chosen host), with the pooled database URL and query time limits (`performance.md`, Database connections),, set live/test env vars, and verify `/api/health` and one end-to-end flow live.
6. Check the motion "Done when" list in `motion.md` (Basic level). Run `blueprint.mjs drift` + `check --update` and commit.

## Phase 4: Launch security check & handover

1. Run `blueprint.mjs scaffold-tests <project-dir> --out tests/security/blueprint-attack.spec.ts` and implement the core checks (owner 403, admin 2FA required, IDOR if accounts exist, webhook signature + replay, headers, secrets, validation).
2. Run the test suite with JSON output → `blueprint.mjs ingest-results` → fix any critical/high finding and retest → `blueprint.mjs certify` → `blueprint.mjs gate --certified`.
3. Feature tests (`scaffold-tests --kind features`, `ingest-results --kind features`), Lighthouse on the home page (`ingest-perf`), the placeholder and broken-link checks, and the real-device list for the owner (`launch-check.md`, 2b and 2c). Run `blueprint.mjs readiness` and `gate --certified --launch` (a load test is optional at this level: run it if a launch spike is expected).
4. Enable automatic Postgres backups at the DB host and write a short `docs/nomsmin/security-report.md` (with the readiness table) and `admin-manual.md` (with the upkeep schedule). Run `blueprint.mjs roadmap` and walk the owner through what's left: accounts in their name, Search Console, upkeep.
5. Run `blueprint.mjs brief <project-dir> --out docs/nomsmin/session-brief.md` and commit.

## Moving up a level (zero rewrite)

When the site grows (a team that needs staff accounts, real orders and refunds, a staging database, the page composer or add-ons):
1. Set `track: intermediate` (or `advanced`) in `docs/nomsmin/decisions.md` and `"track"` in `docs/nomsmin/blueprint.json`. Set `brand.motion.level` to match, or let the owner pick in the Brand tab.
2. Move each existing node to the phase that builds it at the new level, and add the new nodes (staff permissions, orders, content, add-ons). Phases already done stay done.
3. Run `blueprint.mjs render` and pick up from the first phase with planned work. Every existing module, table and theme token stays untouched; `blueprint.mjs scaffold` adds `src/lib/motion.ts` once the level is Intermediate or higher.
