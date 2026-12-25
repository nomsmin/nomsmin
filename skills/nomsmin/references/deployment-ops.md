# Local dev, deployment, migrations and operations

Read in Phase 1 (local stack, environments, CI, staging deploy) and Phase 8 (zero-downtime migrations, backups, domain cutover, rollback). A full-stack site is only production-ready when local dev is reproducible, deploys are predictable, and bad releases can be rolled back in minutes.

## 1. Reproducible local development

Set up in Phase 1 so any developer (or agent) can run the whole app with two commands:

- `docker-compose.yml` for local backing services:
  - **Postgres 16** (matching production major version)
  - **Mailpit** (captures every outgoing email locally with a web inbox at `http://localhost:8025` — never send real emails from local dev)
  - Optional **MinIO** (S3-compatible local storage for testing presigned uploads offline)
- `.env.example` committed with every required variable documented in one plain sentence; `.env.local` git-ignored.
- **Three explicit seed scripts** (never mixed):
  1. `db:seed:super-admin`: creates the first super admin from env with a one-time setup token (safe for staging/production bootstrap).
  2. `db:seed:dev`: small, realistic local dataset (5–10 products, sample orders, test customer + moderator) for daily coding.
  3. `db:seed:scale`: generates 10,000 rows for Phase 4/8 pagination and `EXPLAIN ANALYZE` checks.

## 2. Environments and database isolation

| Environment | Database | Payment keys | Indexing (`robots.txt`) | Purpose |
| --- | --- | --- | --- | --- |
| **Local** | Local Docker Postgres | Test / stubbed | Blocked | Feature development and unit tests |
| **Preview / Staging** | Dedicated staging DB (or Neon branch per PR) | Provider test/sandbox mode | `Disallow: /` + `X-Robots-Tag: noindex` | E2E tests, owner review, Phase 8 attack suite |
| **Production** | Managed Postgres with PITR + TLS + IP/network lock | Live keys (entered by owner) | Allowed (blocking `/admin`, `/account`, `/api`) | Real customers |

**Rule:** production and staging never share a database, storage bucket, webhook secret or API key.

## 3. Background jobs by hosting target

Pick the worker model that matches where the site runs (recorded in `decisions.md`):

- **Serverless (Vercel + Neon / Supabase — the default):**
  - Write domain events to `event_outbox` inside the database transaction.
  - Drain the outbox with an authenticated cron endpoint (`/api/internal/outbox`, protected by a `CRON_SECRET` header) running every minute, or hand off to **Inngest** / **Trigger.dev** for long-running jobs (PDFs, bulk CSV exports, video/image processing) that exceed serverless timeouts.
  - Use row-level locking (`SELECT ... FOR UPDATE SKIP LOCKED`) so concurrent cron ticks never process the same outbox row twice.
- **VPS / Container (Docker, Coolify, Railway, Fly.io):**
  - Run **pg-boss** in a dedicated worker process (`npm run worker`) alongside the web server, using the same Postgres database.
- **Dead letters:** after N retries with exponential backoff, mark the job `failed` and surface it in the Admin Dashboard alerts panel with a manual "Retry" button (`audit`-logged).

## 4. Zero-downtime migrations (expand–contract)

Never run a destructive schema change against live traffic in one deploy:

1. **Additive changes** (new tables, new nullable columns, new indexes created `CONCURRENTLY` on large tables) deploy safely before the new app code starts.
2. **Renames or type changes** use **expand → backfill → switch → contract**:
   - Deploy 1: add the new column (`nullable`), dual-write both old and new columns.
   - Backfill existing rows in small batches (never lock the whole table in one giant `UPDATE`).
   - Deploy 2: read from the new column, add `NOT NULL` constraint after verifying zero nulls.
   - Deploy 3 (after backup and soak): drop the old column.
3. **Backup first:** always take a snapshot/backup before any risky migration, and test migrations against staging before production.

## 5. Deploy order, observability and rollback

- **Deploy sequence:** CI green (typecheck, lint, unit tests, raw-colour check, build, E2E smoke) → database migrations run automatically → new app version rolls out → smoke check `/api/health` (verifies app + DB + required env).
- **Structured logging:** emit single-line JSON logs on the server with `requestId`, `actorId` (when signed in), `route`, `durationMs` and `status`. Never log passwords, session cookies, tokens, card numbers or full PII.
- **Health endpoints:**
  - `GET /api/health`: lightweight check (process + `SELECT 1` DB check with a short timeout) returning `200` or `503`. No secrets or stack traces in the response.
- **Automatic rollback:** a bad release should undo itself, not wait for someone to notice. Deploy to staging and run the smoke test there first. On production, CI (or the host's checks) calls `/api/health` and a short smoke test right after the release goes live, and watches the error rate for the first few minutes. If either fails, it promotes the last green release again (Vercel: `vercel rollback` or `vercel promote <previous>`; Fly: `fly releases rollback`; Railway: redeploy the previous deployment; a VPS: switch the symlink or container tag back) and tells the owner in plain words. Because migrations are expand-then-contract, the previous version always still works with the database. `scan-project` flags CI with no post-deploy check.
- **Rollback runbook** (include in `admin-manual.md` / repo docs), for anything the automatic rollback can't fix:
  1. Roll back the app deployment to the previous green release in the host dashboard (one click on Vercel/Railway/Fly).
  2. Because migrations are backwards-compatible (expand–contract), the previous app version keeps working cleanly.
  3. If a migration corrupted data, enable **maintenance mode**, restore from point-in-time recovery (PITR) to just before the bad deploy, verify on a scratch DB first, then swap and disable maintenance mode.

## 6. Domain, SSL and launch cutover checklist

1. Point apex and `www` DNS records to the host; configure one canonical redirect (`www` → apex or vice versa).
2. Confirm automatic TLS certificate is active and HTTPS redirects cleanly.
3. Add email DNS records (`SPF`, `DKIM`, `DMARC`) and verify inbox delivery.
4. Register **production webhook URLs** with each payment provider (Stripe, bKash, SSLCommerz) and paste the new live signing secrets into production env vars.
5. Flip `robots.txt` from staging block to production indexing.
6. Run **one real low-value transaction** end-to-end (checkout → webhook → confirmation email → invoice PDF → refund) and confirm everything clears cleanly.
