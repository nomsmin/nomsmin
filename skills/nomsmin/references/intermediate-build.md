# Intermediate build (7 phases, 0 to 6)

Read when the user picks the **Intermediate** level: online stores, booking sites, course and membership sites, and busy content sites with many pages and a small team. It sits between **Basic** (`basic-build.md`, phases 0 to 4) and **Advanced** (`build-phases.md`, phases 0 to 9).

Intermediate gets the real back office a business runs on every day (staff accounts with permissions, orders, refunds, invoices, a staging site, editable content), with fewer phases than Advanced, because it skips what only big apps need. All eleven safety rules in `SKILL.md` apply, exactly as on every level.

## What it includes and what waits for Advanced

| Included in Intermediate | Waits for Advanced |
| --- | --- |
| Everything in Basic | |
| Staff accounts: super admin, admin and moderators with the permission checklist, 2FA for every staff account, audit log | "Log in as user" (impersonation) |
| Full admin shell: sidebar, command menu search, dashboard cards, user list and profiles, Maintenance Console | Multi-tenant platforms (many businesses on one app) |
| Products, bookings or courses, orders, customers, coupons, presigned uploads | Drag-and-drop page composer and revision history |
| Payments with refunds and invoices, the event system and background jobs | OpenTelemetry tracing and local Docker Mailpit |
| A staging site with its own database, CI running typecheck, lint and tests | Add-ons from `addons.md` (chat inbox, loyalty, copy-as-rule and others) |
| Editable pages built from fixed sections, menus, media library, drafts | Advanced motion: drag to reorder, live updates, optimistic rollbacks |
| Customer account area, branded emails, legal pages, SEO, accessibility pass | |
| Intermediate motion from `motion.md`: add-to-cart, cart drawer, galleries, shared elements | |
| The full launch and attack check with the security report and release gate | |

## Phase 0: Plan

1. Ask setup questions 1 (with the goal), 2, 3, 5, 6, 8, 9 and 10 from `SKILL.md` (in one message for "decide for me", one at a time with the design questions for "customize now"; multi-tenant, add-ons and year-one size use their defaults, marked `(assumed)`). Load the industry pack if one fits. Then give the reality check from `SKILL.md` Step 2 and invent the design (`design-invention.md`).
2. Generate the starter blueprint, then extend it with the pack's pages, tables and permissions:
   ```bash
   node <skill-dir>/scripts/blueprint.mjs init <project-dir> --level intermediate \
     --name "<Site Name>" --type store|booking|content|saas --preset <preset>
   ```
3. Write `decisions.md` (`track: intermediate`) and `data-model.md` for the chosen modules only.
4. Show the user `blueprint.html` (Roadmap first, then Map, Flow and the **Brand** tab, where the motion level is set) and get a go. Draft `content-plan.md` (`content.md`, Content plan) so the owner can start on words and photos while you build.

## Phase 1: Foundation & live screen

Follow Advanced Phase 1 in `build-phases.md` without OpenTelemetry tracing and Docker Mailpit:
1. Next.js App Router + TypeScript + Tailwind, Postgres + Drizzle with the pooled URL, a sized pool and query time limits (`performance.md`, Database connections), `src/env.ts`, the action result contract and error boundaries.
2. `blueprint.mjs scaffold`: `theme.css`, `motion.css`, the `Reveal` component, `src/lib/motion.ts` (spring presets), `permissions.ts`, `incidents.ts` and the starter home page. Install `motion` and wrap the app in `<MotionConfig reducedMotion="user">`.
3. Deploy to staging with its own database, add CI (typecheck, lint, tests) and error monitoring.
- **Done when:** the branded home page runs on `localhost:3000` and on staging in light and dark mode, with its hero entrance, built from `visual-design.md` patterns and through the screenshot loop with nothing from the ban list left; there's a real favicon; `check-tokens.mjs` passes; CI is green; and a deliberately thrown error shows up in error monitoring.

## Phase 2: Auth & staff roles

Follow Advanced Phase 2 (`roles-permissions.md`, `security.md` Auth and access) without impersonation.
- Login for customers and staff, super admin / admin / moderator plus the pack's roles, the permission checklist, server-side checks on every staff action, 2FA for every staff account, audit log entries for every admin action and role change.
- **Done when:** a moderator calling an admin-only action directly gets 403 in a test, 2FA blocks staff access until it's set up, and audit entries appear for role changes.

## Phase 3: Admin & core features

Advanced Phases 3 and 4 together: the admin shell (`admin-panel.md`, `ui-patterns.md` Cards and Admin defaults, `maintenance-console.md`) and the core modules (`products-orders.md`, the pack).
- Sidebar, command menu, dashboard cards with loading and error states, user list and profiles, `/admin/maintenance`.
- Products, bookings or courses, categories, orders (payment stubbed for now), customers, coupons, presigned uploads.
- Admin motion follows **Quiet admin** in `motion.md`. The storefront pages built here (product list and product page) get their Intermediate motion: card hover and press, gallery swipe, tabs, skeleton to content.
- **Done when:** an admin can create one item of each chosen type, a test customer can place an order with the payment stubbed, coupons apply on the server, a moderator's search results exclude what they can't see (tested on the server), and list pages stay fast with 10,000 seeded rows.

## Phase 4: Payments, emails & deploy

Advanced Phase 5 (`payments-events.md`, `deployment-ops.md` Jobs, risk flags 2 and 3).
- Gateways with server-computed totals, verified idempotent webhooks, refunds, invoices, the event system and background jobs, transactional emails with the brand header.
- Add-to-cart, cart drawer and checkout steps get their Intermediate motion (`motion.md`).
- Deploy to production behind the staging check.
- **Done when:** replaying the same webhook twice changes nothing the second time (tested), a failed payment never grants access, a refund reverses access where it should, every money path has a unit test, and one end-to-end order works on staging.

## Phase 5: Content & customer side

Advanced Phases 6 and 7 without the page composer: `content.md` (fixed-section pages, menus, media library, drafts, branding editor with the contrast check) and `customer-side.md` (account area, branded emails and icons, legal pages, analytics with the goal, spam protection, SEO, accessibility pass).
- Finish the site's Intermediate motion and check it against `motion.md` (Reduced motion, Loops and performance, Done when).
- Run the screenshot loop on every public page (`visual-design.md`) and fix until nothing from the ban list is left.
- **Done when:** the owner can edit and publish a page's sections without code, a customer can sign up, buy, find their purchase in their account and get the emails, Lighthouse accessibility is 95 or higher on key pages, the sitemap validates, and the motion "Done when" list passes, including reduced motion and a 4x slower CPU.

## Phase 6: Launch & attack check

Advanced Phase 8 in full: `launch-check.md`, `attack-tests.md`, `security.md` (Find, fix and retest), `deployment-ops.md` (4 to 6).
- `blueprint.mjs scaffold-tests`, run the attack suite, fix and retest every high and critical finding, `ingest-results`, `certify`, `gate --certified`.
- Feature tests, performance budgets, a load test on staging, the placeholder, link and real-device checks (`launch-check.md`, 2 to 2c), `blueprint.mjs readiness`, contrast in both themes, backups with a tested restore, domain cutover and the rollback runbook, `security-report.md` and `admin-manual.md`, then `gate --certified --launch`.
- **Done when:** the same as Advanced Phase 8: no open critical or high items, every user-only step listed, budgets met or explicitly waived, a restore tested, and the gate passes.

## Moving up to Advanced

When the business needs impersonation, a page composer, many tenants, tracing or add-ons: set `track: advanced` in `decisions.md` and `blueprint.json`, move each node to its Advanced phase (admin shell 3, core 4, payments 5, content 6, customer side 7, launch 8), add the new nodes, and run `blueprint.mjs render`. Nothing built so far is rewritten.
