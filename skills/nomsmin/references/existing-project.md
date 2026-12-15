# Existing-project mode

Read this before touching anything when `scan-project.mjs` finds an existing app (a `package.json` with a framework, existing source, or an existing database schema). The job here is different from a new build: **understand first, then fill gaps without breaking what works.**

## The one rule

**Never create a second auth system or a second user table. Never merge two of them yourself.** If the project already has auth (NextAuth/Auth.js, Clerk, Supabase Auth, Lucia, Firebase, Passport, custom), Nomsmin builds roles, permissions and the admin panel **on top of it**. If there's a conflict (two user tables already, or the user asks for Better Auth while NextAuth is live), stop and explain the options in plain words, and let the user choose. Record the choice in `decisions.md`.

The same applies to other "one of" systems: ORM, payment provider integration, file storage, email sender, CSS approach. Use what's there unless the user decides to migrate, and if they do, migration is its own planned phase.

## Step 1: Scan

1. Run `node <skill-dir>/scripts/scan-project.mjs <project-dir>` and read its JSON. It reports the framework, router type, auth, ORM, database driver, user-like tables/models, admin routes, payment libraries, UI libraries, security red flags (committed `.env`, client-only role checks, `dangerouslySetInnerHTML`, raw SQL concatenation, wildcard CORS), and readiness findings beyond security (no connection pooling, outside calls with no time limit, lists with no page limit, foreign keys with no index, files written to local disk, whole pages shipped as client code, no tests, no CI) with a score per check.
2. **Build a knowledge graph with Graphify** if it's installed. If `graphify` isn't on PATH (common right after installing, before the terminal restarts), use the full path `check-companions.mjs` reports in `graphifyCli`. Run the graphify skill on the project (`/graphify .` in Claude Code, `$graphify .` in Codex, or ask for it by name elsewhere). Then use `graphify query "<question>"` for targeted questions such as "where are users created", "which routes are admin-only", "how is payment confirmed". Graphify's output in `graphify-out/` (`GRAPH_REPORT.md`) is the map for the rest of this work. Add `graphify-out/` to `.gitignore` unless the user wants it committed.
3. If Graphify isn't available, map it by hand: read `package.json`, the schema files (`prisma/schema.prisma`, `drizzle/`, `src/db/schema*`, SQL migrations), the route tree (`app/`, `pages/`), auth config, middleware/proxy, and env usage (`process.env.`). Note what you couldn't verify.
4. If there's a live database the user can give read access to (a staging DB URL), introspect it (`drizzle-kit pull`, `prisma db pull`, or Graphify's `--postgres` extra). Never introspect production without asking.

## Step 2: Gap report

Write `docs/nomsmin/gap-report.md` using `assets/gap-report-template.md`. For each item in Nomsmin's **core list** (below), mark it:

- **Exists, fine:** keep it, and note where it lives.
- **Exists, risky:** works but breaks a safety rule (for example, an admin check only in a client component). These go to the top of the report as **security findings**, with severity.
- **Partial:** exists but is missing pieces (roles but no moderator permissions, say).
- **Missing:** Nomsmin will build it.
- **Conflict:** something Nomsmin would add collides with something present. List the options and **ask**.

Core list to compare against: auth, roles and moderator permissions, 2FA for admins, server-side permission checks, audit logs, anywhere-to-anywhere admin navigation, user profiles, product core and type modules, categories, orders, customers, payments, refunds, invoices, coupons, posts and pages, page composer, revision history, media library, notifications, settings, dashboard, customer account area, email templates, soft delete, backups, event system, env validation, migrations, staging, CI/CD, error monitoring, legal pages, technical SEO, accessibility, mobile-friendly admin, security headers, rate limiting, spam protection on public forms, connection pooling and query time limits, indexes on foreign keys, pagination, background jobs, time limits on outside calls, tests (unit and end-to-end), CI with typecheck and lint, analytics with a goal, and Search Console.

The scan's **readiness** section (or `blueprint.mjs readiness <project> --md`) scores six checks beyond security: grows with traffic, industry standard, fast and smooth, clean code, tested, and server and database. Put its table in the gap report under the security findings, so the owner sees what's unsafe and what will be slow or fragile. These are heuristics from reading the code: confirm a finding before planning work on it.

Then draw `blueprint.json` for the project as it is (`status: "built"`, real file paths), and add what Nomsmin will build as `planned` (see `blueprint.md`). Run `blueprint.mjs check` to catch pages missing from the map, and `render` so the owner can see their site's wiring. Staff actions with no permission show up red in the visual map: those are the security findings, drawn.

End the report with a **proposed plan**: which Nomsmin phases apply, in what order, and what's skipped because it already exists. Security findings rated high are fixed first, as "Phase 0.5: urgent fixes", before any new features.

## Step 3: Agree, then build

- Show the user the gap report summary: the top security findings, the conflicts needing their decision, and the proposed phase plan.
- **A conflict blocks only the work that depends on its answer.** Don't guess the answer, but keep building whatever doesn't need it. Example: a `User` vs `Customer` question blocks merging people tables and the customer account area, but it doesn't block staff roles on the login table, because those attach to `User` either way. If the user said to carry on without them ("I'm away", "don't wait on me"), finish the independent work they asked for (urgent fixes first, then the phases that don't depend on open questions), and leave the dependent pieces listed in `progress.md` with the question.
- Map Nomsmin's conventions onto the existing code instead of rewriting: put new modules beside existing ones, and match their naming, styling and ORM.
- Database changes are **additive migrations** (new tables, new nullable columns). Renames and drops need an explicit migration plan the user approves, and a backup first.
- For an existing user table, add roles via a new column or a `user_role` / `moderator_permission` table keyed to the existing user ID. Don't copy users into a new table.
- Keep the app working after every phase. Run the existing test suite before and after; if there's no test suite, add smoke tests for the critical paths before changing them.

## Common situations

| Found | Do |
| --- | --- |
| NextAuth/Auth.js with a Prisma `User` model | Keep it. Add `role` + `moderator_permission`, enforce 2FA for staff with a TOTP library tied to the existing user, and build `requirePermission()` around `auth()` |
| Clerk | Keep it. Store roles in Clerk metadata or a local table keyed by Clerk user ID, and verify on the server with Clerk's server helpers. 2FA via Clerk's MFA |
| Supabase Auth | Keep it. Roles in a `profiles` table plus RLS policies; server-side checks still happen in actions |
| `users` **and** `customers` tables both holding people | Conflict. Explain the risks and ask whether to keep both (linked by ID) or plan a merge as its own phase |
| Admin page guarded only in a client component (`useSession` + redirect) | High-severity finding. Add a server-side check in the layout **and** in every action/API it calls |
| `.env` committed to git | High severity. Add to `.gitignore`, remove from the index, and tell the user to **rotate every key in it** (history keeps it). Run a secret scan |
| No migrations (schema pushed by hand) | Baseline the current schema as migration 0 before any change |
| Pages Router | Fine. Nomsmin's patterns apply; build new admin screens in the App Router only if the user agrees to mix routers |
| Not Next.js (Remix, SvelteKit, Laravel, Django…) | Tell the user Nomsmin's code defaults target Next.js + Postgres. Its plan, checklists, permission model and admin design still apply; adapt the code to their stack and say so in `decisions.md` |
| Not Postgres (MySQL, MongoDB) | Keep their database. Adjust Postgres-specific advice (exclusion constraints, `timestamptz`, pg-boss) and note the substitutes in `decisions.md` |
