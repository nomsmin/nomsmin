# Plain-language Maintenance Console & Incident Journal

Read in Phase 3 (admin console shell), Phase 8 (launch readiness) and whenever anything breaks in staging or production.

Most error trackers show raw stack traces that only engineers can read. Nomsmin adds a **plain-language Maintenance Console**, both inside your built app's admin panel (`/admin/maintenance`) and inside Nomsmin's project memory (`docs/nomsmin/incidents.json` + the **Maintenance** tab in `blueprint.html`). Anyone on the team can open it at any time and immediately read:

> *"At 2026-12-13 14:15 UTC, Customer usr_8f2a clicked **Place Order** on `/checkout`, and it failed because **bKash payment API timed out**."*

## 1. Two layers that stay in sync

| Layer | Where it lives | Who uses it |
| --- | --- | --- |
| **In-app Admin Maintenance Console** | `/admin/maintenance` + `system_incident` Postgres table | Site owners, moderators, and support staff watching the live site |
| **Nomsmin Incident & Lesson Journal** | `docs/nomsmin/incidents.json`, `docs/nomsmin/lessons.md`, and `blueprint.html` (**Maintenance** tab) | Coding agents and engineers diagnosing, fixing, and preventing regressions |

## 2. What gets captured (and what is never stored)

Capture failures automatically inside your guarded `action` wrapper, API route error handlers, `error.tsx` boundaries, webhook handlers, and outbox job workers:
- **What to record:** timestamp (UTC), `node` (exact `blueprint.json` node ID, e.g. `action.order.place`), `route`, `who` (the role plus a masked user ID, e.g. `Customer usr_8f2a`; staff may be shown by their display name, e.g. `Moderator Sara`, but customers never by name or email, because this log is read by staff and committed to `docs/nomsmin/`), `what` (plain action label, e.g. `clicked Refund Order`), `cause` (mapped to a plain-language reason), `severity` (`critical` / `high` / `medium` / `low`), `requestId`, and occurrence `count` (dedupe identical active issues instead of flooding the console).
- **Never record:** passwords, session cookies, auth tokens, API keys, full card numbers, OTP codes, or raw database connection strings. Scrub sensitive keys before persisting.

`blueprint.mjs scaffold` generates `src/lib/maintenance/incidents.ts` pre-typed with every page and action node ID from `blueprint.json`, including `formatIncidentSentence()`.

## 3. Data model for the built site (`system_incident`)

Add to Phase 3 (permission `audit:view` to read, `settings:edit` or `admin` to resolve):
- `id`, `node_id`, `route`, `severity`, `status` (`open` | `investigating` | `fixed`)
- `who`, `what`, `cause`, `summary` (the plain-English sentence)
- `count`, `first_seen_at`, `last_seen_at`, `request_id`
- `fix_note`, `fix_commit`, `resolved_by`, `resolved_at`

Keep a short technical details drawer (HTTP status, `requestId`, Sentry link) collapsed by default so founders see plain English first and engineers can expand the trace in one click.

## 4. The Nomsmin fix-and-remember loop

Whenever something breaks in staging, production, or a test run:

1. **Log it** so it's stored in Nomsmin permanently:
   ```bash
   node <skill-dir>/scripts/blueprint.mjs incident add <project-dir> \
     --node action.order.place \
     --who "Customer usr_8f2a" \
     --what "clicked Place Order" \
     --cause "bKash payment API timed out after 8s" \
     --severity high
   ```
2. **Check blast radius before touching code:** run `blueprint.mjs impact <project-dir> <node-id>` (and Graphify if installed) so fixing one bug doesn't quietly break another flow.
3. **Write a failing regression test first**, make the smallest clean fix (Ponytail discipline), and re-run the test suite + `blueprint.mjs drift`.
4. **Resolve and save the lesson** so future sessions see the lesson and don't repeat the mistake:
   ```bash
   node <skill-dir>/scripts/blueprint.mjs incident resolve <project-dir> INC-01 \
     --fix "Added 10s AbortSignal timeout + retryable pending state" \
     --commit <short-sha> \
     --lesson "Always pass AbortSignal.timeout() on external payment provider calls and leave order pending_payment for reconciliation."
   ```
   Resolving with `--lesson` automatically appends the invariant to `docs/nomsmin/lessons.md`, which `blueprint.mjs brief` surfaces at the start of every future session.
5. **Re-render:** run `blueprint.mjs render <project-dir>` so `blueprint.html`'s **Maintenance** tab stays up to date. `blueprint.mjs gate` blocks release while any `critical` or `high` incident remains open.
