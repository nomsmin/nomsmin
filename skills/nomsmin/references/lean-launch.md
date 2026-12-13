# Lean Launch track (4 phases, live screen in 10 minutes)

Read when the user picks **Lean Launch** (recommended for solo founders, first-time vibe coders, small MVPs, and anyone who wants a real, secure live website fast without enterprise ceremony).

Lean Launch keeps Nomsmin's real architecture (`src/modules/`, Postgres + Drizzle, `src/styles/theme.css`, `blueprint.json`) and its non-negotiable security floor, while cutting token burn by **60–90%** and putting a branded working app on `localhost:3000` inside the first 10 minutes.

## What stays vs what waits until you grow

| Always included in Lean Launch (non-negotiable) | Deferred until you upgrade to Full System |
| --- | --- |
| Real Next.js App Router + Postgres + Drizzle | Multi-role moderator checklist & impersonation |
| One auth system, one `user` table, server-side auth checks | Separate staging database & GitHub Actions CI matrix |
| Server-computed money & verified, idempotent payment webhooks | OpenTelemetry tracing & local Docker Mailpit |
| `src/env.ts` validation, `.env*` git-ignored, zero raw hex colours | Full drag-and-drop page composer & revision history |
| Branded light + dark `theme.css` from the **Brand** tab | Complex add-ons (chat inbox, copy-as-rule, loyalty) |
| Proof-backed Phase 4 security test gate & plain-language Maintenance Console | Mandatory staff 2FA (turn on as soon as you add helpers) |

## Phase 0: Quick plan & brand (5 minutes)

Ask at most **5 short questions** in one message (skip anything already answered):
1. **What are you building, and who is it for?** (`store`, `saas`, `booking`, or `content`)
2. **Where are your customers & how will they pay?** [USD + Stripe; Bangladesh: BDT + bKash / SSLCommerz / COD]
3. **Brand vibe & logo?** Pick a preset (`warm-craft`, `swiss-saas`, `editorial`, `clinical`, `minimal`, `bold-retail`) or paste colours/logo.
4. **Owner email** (for the first admin login).
5. **Where will it run?** [Vercel + Neon Postgres]

Generate the starter blueprint in 50 ms — **never hand-write 200 lines of JSON**:

```bash
node <skill-dir>/scripts/blueprint.mjs init-lean <project-dir> \
  --name "<Site Name>" --type store|saas|booking|content --preset swiss-saas
```

Save the answers to `docs/nomsmin/decisions.md` (`track: lean`), open `docs/nomsmin/blueprint.html` so the user can tweak their logo/colours/fonts in the **Brand** tab, and get a quick "go".

## Phase 1: Live branded screen on `localhost:3000` (10 minutes)

Goal: **the user sees their real, branded site running immediately**, not two hours of invisible infra.

1. Create the Next.js App Router + TypeScript + Tailwind app (if new).
2. Run deterministic scaffolding (zero wasted tokens):
   ```bash
   node <skill-dir>/scripts/blueprint.mjs scaffold <project-dir>
   ```
   This writes `src/styles/theme.css`, `src/lib/auth/permissions.ts`, `src/lib/maintenance/incidents.ts`, and a token-styled starter `src/app/page.tsx`.
3. Wire `src/styles/theme.css` in `layout.tsx` (with `next-themes` + fonts), add `src/env.ts`, connect Drizzle + Postgres, and add `/api/health`.
4. Start the dev server, look at `http://localhost:3000` in light and dark mode, run `check-tokens.mjs` and `blueprint.mjs check --update`, and commit: `nomsmin: lean phase 1 - live app`.

## Phase 2: Login, core feature & simple owner admin

1. Run `blueprint.mjs context <project-dir> --phase 2` and `slice --phase 2`.
2. Add Better Auth (email/password, single `user` table, `role`: `super_admin` | `customer`), `requirePermission()`, and server-checked `/admin` layout.
3. Build the core feature from the slice (products CRUD / workspace / bookings / leads) inside `src/modules/<domain>/` with shared Zod schemas and server-side checks.
4. Build a clean `/admin` dashboard (today's summary, core table, and plain-language Maintenance status).
5. Prove a customer calling an owner action directly gets `403`, run `blueprint.mjs drift` + `check --update`, and commit.

## Phase 3: Payments, emails & live deploy

1. Run `blueprint.mjs context <project-dir> --phase 3` and `slice --phase 3`.
2. Wire checkout/billing with **server-computed totals** (minor units) and **verified, idempotent webhooks** (`webhook_event` unique key).
3. Add essential transactional emails (order/booking/welcome receipt) using the brand header.
4. Deploy straight to Vercel + Neon (or chosen host), set live/test env vars, and verify `/api/health` and one end-to-end flow live.
5. Run `blueprint.mjs drift` + `check --update` and commit.

## Phase 4: Lean launch security check & handover

1. Run `blueprint.mjs scaffold-tests <project-dir> --out tests/security/blueprint-attack.spec.ts` and implement the core checks (owner 403, IDOR if accounts exist, webhook signature + replay, headers, secrets, validation).
2. Run the test suite with JSON output → `blueprint.mjs ingest-results` → fix any critical/high finding and retest → `blueprint.mjs certify` → `blueprint.mjs gate --certified`.
3. Enable automatic Postgres backups at the DB host and write a short `docs/nomsmin/security-report.md` and `admin-manual.md`.
4. Run `blueprint.mjs brief <project-dir> --out docs/nomsmin/session-brief.md` and commit.

## Upgrading from Lean Launch to Full System (zero rewrite)

When the site grows (hiring moderators, needing 2FA/impersonation, staging DB, page composer, or Phase 9 add-ons):
1. Change `track: full` in `docs/nomsmin/decisions.md` and remove `"track": "lean"` from `docs/nomsmin/blueprint.json`.
2. Add the new nodes (moderator permissions, content composer, add-ons) to `blueprint.json` under Phases 2–9.
3. Run `blueprint.mjs render` and pick up cleanly from the new phases — every existing module, table, and theme token stays untouched.
