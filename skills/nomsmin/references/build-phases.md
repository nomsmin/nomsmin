# Build phases: tasks and definition of done

These are the **Advanced** build's 10 phases (0 to 9). Basic (`basic-build.md`) and Intermediate (`intermediate-build.md`) use shorter phase lists that point back here for shared tasks.

Each phase lists its tasks, the risk flags to re-check (numbers refer to `risk-flags.md`), and a definition of done. "Done" means every box is true, it's recorded in `docs/nomsmin/progress.md`, and it's committed. Skip tasks for modules the user didn't choose.

## Phase 0: Plan
- Ask the setup questions (SKILL.md), including the goal, and write `decisions.md`.
- Existing project: run the Graphify scan and write `gap-report.md` before anything else (`existing-project.md`).
- Draw `data-model.md`: the tables for the chosen modules only, as a Mermaid ER diagram, with a one-line purpose per table.
- List the admin sections this site needs (core plus chosen modules) and the moderator permissions they imply.
- Draw `blueprint.json` (`blueprint.md` explains how): every page with its route and parent, the sections and actions on it, the permission each staff action needs, the tables it reads and writes, the events it emits and what they trigger, plus the `brand` object (logos, light/dark + status colours, Display/Body/Mono fonts, full type scale). Give each item its phase and planned file. Run `blueprint.mjs validate` until it's clean, then `render`.
- Risk check: 1, 2, 8, 9. Write any that apply into `decisions.md` under "Risks to watch".
- Run `blueprint.mjs roadmap` and draft `content-plan.md` (`content.md`, Content plan), so the owner knows from day one what only they can do (accounts in their name, words, photos, legal review) and can start while the build runs.
- **Done when:** the user has seen the decisions, the data model, the phase list and `blueprint.html` (the **Roadmap** tab, and the **Brand** tab for logos, colours and typography), and said go. No app code yet.

Every later phase starts with `blueprint.mjs slice --phase N` and ends with `blueprint.mjs check --update` plus `render`, so the map always shows what's planned, building, built and tested.

## Phase 1: Foundation & first live screen
- Create the Next.js app (TypeScript strict, App Router, Tailwind, ESLint) or align the existing one.
- Run `blueprint.mjs scaffold <project-dir>` right away so `src/styles/theme.css`, `src/lib/auth/permissions.ts`, `src/lib/maintenance/incidents.ts`, and a **token-styled starter `src/app/page.tsx`** exist immediately, so the user sees a real branded screen on `localhost:3000` early in Phase 1.
- Wire `theme.css`, `next-themes`, self-hosted fonts, and `check-tokens.mjs` (CI gate failing on raw colours outside `theme.css`).
- Folder structure from `architecture.md`. Path aliases. Local dev `docker-compose.yml` (Postgres + Mailpit) and seed scripts (`deployment-ops.md`) on the Advanced level.
- `src/env.ts`: validated env; build fails on missing vars. `.env.example` committed, `.env*` git-ignored.
- Postgres connection with pooling (pooled URL for the app, direct URL for migrations), a pool sized for the host, and query time limits (`performance.md`, Database connections). Drizzle schema for the Phase 1 tables (`setting`, `audit_log`, `event_outbox`, `webhook_event`) and the first migration.
- Security headers and HTTPS redirect in `next.config` (see `security.md`, Network).
- Standard `ActionResult<T>` contract and error boundaries (`global-error.tsx`, `error.tsx`, `not-found.tsx` — `forms-errors-media.md`).
- Sentry (or chosen error monitor), `instrumentation.ts` for OpenTelemetry, `/api/health`.
- CI pipeline: typecheck, lint, `check-tokens.mjs`, test, build.
- Staging deploy with its own database.
- **Done when:** the user can open a real branded screen on `localhost:3000` in light and dark mode, designed to `visual-design.md` and checked with the screenshot loop, with a real favicon, `check-tokens.mjs` passes, the app builds and deploys to staging, `/api/health` returns OK against the staging DB, CI is green, and a deliberately thrown error shows up in error monitoring.

## Phase 2: Auth and roles
- Better Auth (or the existing auth) with email/password, email verification, password reset links that expire (one hour or less, single-use).
- Roles: `super_admin`, `admin`, `moderator`, `customer`. Permission catalogue and moderator checklist (`roles-permissions.md`).
- `requirePermission()` plus the guarded `action` helper. Audit log writer.
- 2FA (TOTP) enforced for every admin-level account before it can open `/admin`. Backup codes.
- Admin layout checks the session and role on the server. Rate limiting on login, reset and 2FA endpoints.
- Seed script: creates the first super admin from `decisions.md`, with a one-time setup link rather than a password in code.
- Unit tests: every role against every permission (a table-driven test), the admin-cannot-touch-admins rule, and moderator toggles.
- Risk check: 4, 7.
- **Done when:** a moderator calling an admin-only action directly (not via the UI) gets 403 in a test, 2FA blocks admin access until it's set up, and audit entries appear for role changes.

## Phase 3: Admin shell
- Collapsible sidebar (search, notifications and switcher in it), top bar, breadcrumbs, mobile-friendly layout.
- Command menu (⌘K / Ctrl+K): global search across users, orders and products, filtered by permission on the server.
- Dashboard overview: today and last 7 days of sales, new users, new orders, alerts; "today" in the site timezone.
- User list (table-first, filters, saved views) and user profile (details, purchases, activity log, prev/next user, actions: ban, message, grant or remove access, mark special or regular).
- Design direction: run Impeccable's setup (or follow the brand in `decisions.md`), write the result into `theme.css` for light and dark, then build shared components from the tokens. The admin uses a neutral base with the brand colour as accent, and each staff member can switch light or dark (`brand-theme.md`).
- UI patterns: skeletons, optimistic updates, undo toasts, shortcut hints (`ui-patterns.md`).
- Risk check: 4, 9.
- **Done when:** you can get from anywhere to any user and back via sidebar and command menu, a moderator's search results exclude what they can't see (tested on the server), and the screens pass a quick Impeccable critique or a manual polish pass.

## Phase 4: Products and orders
- Product core, then only the chosen type modules (`products-orders.md`).
- Categories and subcategories, product SEO fields, scheduled publish and expiry.
- Cart and checkout skeleton (no live payments yet), order lifecycle and statuses, customers view, coupons.
- Inventory and low-stock alerts (physical), download grants (digital), and so on per module.
- Back-end performance basics: pagination, indexes, no N+1 queries, select only needed columns (`performance.md`).
- Risk check: 2.
- **Done when:** an admin can create one product of each chosen type, a test customer can place an order (payment stubbed), coupons apply on the server, and list pages stay fast with 10,000 seeded rows.

## Phase 5: Payments
- `PaymentProvider` interface and the chosen gateways in test mode (`payments-events.md`).
- Webhooks: signature verification, idempotency via `webhook_event`, retries safe, out-of-order safe.
- Refunds (full and partial, permission `payments:refund`), invoices with sequential numbers and PDFs.
- Event system: `order.paid` leads to an email, stock update, access grant, audit entry and admin notification.
- Per-type payment timing (subscriptions renew, bookings may take a deposit, courses grant on payment).
- Risk check: 2, 3.
- **Done when:** replaying the same webhook twice changes nothing the second time (tested), a failed payment never grants access, a refund reverses access where it should, and every money path has a unit test.

## Phase 6: Website content
- Component library for site sections, each with a versioned schema (`content.md`).
- Page composer: build pages from components, drafts, preview, publish, schedule.
- Revision history with restore. Menus. Redirects and 404 manager.
- Branding editor in Settings: logo (light/dark), favicon, colours, fonts and mode, with a live preview in both themes and a server-side contrast gate that blocks unreadable colours (`brand-theme.md`).
- Risk check: 5.
- **Done when:** public pages pass the screenshot loop in `visual-design.md` (nothing from the ban list left), the owner can build and publish a page without code, restoring an old revision works, and a component schema change doesn't break existing pages (tested with a migration).

## Phase 7: Customer side
- Account area: orders, downloads, bookings, courses, subscriptions, addresses, security (password, sessions), data export and delete if GDPR applies.
- Transactional emails from editable templates, using the brand layout. Favicon set, manifest icons, social share images and the invoice header, all from the brand setting. SPF, DKIM and DMARC instructions for the owner.
- Legal pages (privacy, terms, refunds, cookies) as editable pages with a clear "have a lawyer review" note.
- Technical SEO: metadata, sitemap, robots, canonical URLs, structured data, OG images, the Search Console verification tag.
- Analytics with the goal as a server-sent event, after consent; spam protection on every public form (`customer-side.md`).
- Accessibility pass: keyboard navigation, focus states, labels, contrast, reduced motion and the motion "Done when" list (`motion.md`).
- Customer site search. Localisation and number/currency formatting for the chosen locales.
- **Done when:** a customer can sign up, buy, find their purchase in their account and get the emails; account pages and emails pass the screenshot loop; Lighthouse accessibility is 95 or higher on key pages; and the sitemap validates.

## Phase 8: Launch check
- Work through `launch-check.md`: the full security checklist with the find, fix and retest loop (`security.md`), feature tests, performance budgets and a load test, the content, link and real-device checks, contrast in both themes, backups with a tested restore, generating the admin manual with the upkeep schedule, and switching to production keys.
- **Done when:** `security-report.md` opens with a plain-language summary and score plus the launch-readiness table, has no open critical or high items (each fix retested), lists every step only the user can do, every feature test passes, budgets are met or explicitly waived, a restore from backup has been tested, `admin-manual.md` exists, and `blueprint.mjs gate --certified --launch` passes.

## Phase 9: Add-ons
- One add-on at a time from `addons.md`, each as its own mini-phase: plan, build, test, commit.
- Risk check: 4, 6, 7 and 10, depending on the add-on.
- **Done when:** each add-on works, respects permissions on the server, and loads without hurting the performance budgets.
