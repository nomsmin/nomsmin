# Performance

Read the matching section in its phase: Back end and Database connections in Phase 1 and 4, Front end in Phase 7, everything in Phase 8. The budgets at the end are what the launch check measures, and the release gate reads the results (`blueprint.mjs ingest-perf`, then `gate`).

## Front end
1. **WebP or AVIF images:** `next/image` serves modern formats automatically; enable AVIF with `images.formats: ["image/avif", "image/webp"]`. Uploads get responsive sizes on ingest.
2. **Lazy-load images below the fold:** `next/image` lazy-loads by default. Mark only the LCP image (hero, main product image) with `priority`/`preload`.
3. **Debounce search and autocomplete:** 200–300 ms debounce, cancel in-flight requests (AbortController), and show cached results instantly.
4. **Defer third-party scripts until after load:** `next/script` with `strategy="lazyOnload"` (chat, analytics) or `afterInteractive`. Consent-gated scripts load only after consent.
5. **Split JavaScript by page:** the App Router splits by route. Use `next/dynamic` for heavy client-only widgets (charts, editors, maps). Keep `"use client"` boundaries small.
6. **Virtualise long lists:** Virtuoso for lists and tables over ~200 rows that aren't paginated (activity feeds, chat history, media library).
7. **Prevent unnecessary re-renders:** keep state local, split contexts, use memo only after measuring, and use the React Compiler if the project has it. Check with React DevTools Profiler.
8. **Self-host fonts and limit weights:** `next/font` (self-hosted, no layout shift). Two families at most, 2–3 weights each, subset to the scripts needed (Latin plus Bengali, for example).
9. **Server rendering or static generation:** storefront pages are static or ISR. Admin pages are server-rendered with streaming. Avoid client-side data waterfalls.
10. **Stream AI responses token by token:** if the site has AI features, stream via the AI SDK or a `ReadableStream` route and render incrementally.

## Back end and database
1. **Prevent duplicate API calls:** dedupe with `React.cache` on the server, TanStack Query on the client, and idempotency keys for mutations.
2. **Paginate API results:** cursor pagination for large tables, with a maximum page size enforced on the server.
3. **Run independent requests in parallel:** `Promise.all` for independent queries (dashboard tiles), never sequential awaits.
4. **Set timeouts on external API calls:** every `fetch` to a provider gets `AbortSignal.timeout(…)` (5–10 s), plus retries with backoff for idempotent calls.
4b. **Circuit breakers on outside services:** a timeout stops one slow call; a breaker stops calling a provider that's down. Wrap each provider (payments, email, SMS, maps, AI) in a small breaker in `src/lib/breaker.ts`: after 5 failures in a minute it **opens** for 30 s and calls fail fast with a friendly fallback (queue the email for later, show cached data, "payments are slow, try again in a minute"), then one trial call decides whether it closes. Keep the breaker state in Postgres or Redis so every server copy agrees, raise an admin alert when one opens, and never retry a payment inside a breaker. `opossum` or `cockatiel` are fine if you'd rather not write one. `scan-project` flags outside calls with no breaker.
5. **Move slow tasks to a background job queue:** emails, PDFs, image processing, exports, imports and rules go through pg-boss jobs, not requests.
6. **Fix N+1 queries:** load relations in one query (joins, `inArray`). Log query counts per request in development and fail a test if a list endpoint runs more than a few queries.
7. **Add database indexes for common queries:** every foreign key, plus filter and sort columns on admin lists. Check with `EXPLAIN ANALYZE` on seeded data.
8. **Select only the columns you need:** lists select list columns, never `SELECT *` on wide tables (descriptions, JSONB).
9. **Use connection pooling:** the pooled connection string (PgBouncer, Neon pooler, Supabase pooler) for the app, and the direct connection for migrations. Size the pool for serverless (see Database connections below).
10. **Cache frequently accessed data:** `unstable_cache` / `use cache` with tags, revalidated on admin edits (settings, menus, categories, product pages). Use Redis only if needed.
11. **Place servers close to the database:** the app region matches the DB region. Pick the region nearest most of your customers (for South Asia, Singapore or Mumbai are usually closest).

## Database connections (Phase 1, re-checked in Phase 4 and 8)
A site can be fast with ten visitors and fall over with a thousand because of how it talks to the database. These rules keep it steady. Why: every serverless function instance opens its own connections, and Postgres only allows a few hundred in total.
1. **Two URLs:** `DATABASE_URL` is the pooled one (Neon `-pooler` host, Supabase port 6543, PgBouncer) for the app; `DIRECT_URL` is the direct one, used only by migrations. Transaction-mode poolers don't support prepared statements, so turn them off in the driver (`prepare: false` in postgres.js; the pooled URL settings for Prisma).
2. **Small pool per instance:** on serverless, `max: 1` to `5` per instance (or the host's serverless driver, such as `@neondatabase/serverless`). On a VPS, size the pool to the database's limit divided by the number of app processes, leaving room for migrations and admin tools.
3. **Time limits on every query:** set `statement_timeout` (5 to 10 s for the app role, e.g. `ALTER ROLE app SET statement_timeout = '10s'`, or `options=-c statement_timeout=10000` in the URL), `idle_in_transaction_session_timeout` (about 30 s), and a connection timeout in the driver (about 5 s). A runaway query then fails fast instead of holding a connection forever.
4. **Retry once on a hiccup:** a dropped connection, a pooler restart or a serialization failure (`40001`, `40P01`) is retried once or twice with a short backoff, but only for reads and for writes that are idempotent or inside a transaction that's safe to repeat. Never blindly retry a payment or an email.
5. **Clean shutdown:** on a VPS or container, close the pool on `SIGTERM` (`await pool.end()`) so deploys don't cut queries in half. Serverless hosts handle this themselves.
6. **Transactions stay short:** no outside API calls inside a database transaction. Do the call first (or after, through the outbox), then the transaction.
7. **When to add more:** scale from setup question 11 (year-one size). Under about 100 orders a day: one database, the pooler and caching are enough. Read-heavy at real scale (thousands of visitors at once): add a read replica for reports and search. Hot counters, rate limits across many servers, or sessions on a VPS cluster: add Redis (Upstash on serverless). Record the choice and why in `decisions.md`.

## Delivery and infrastructure
1. **CDN for static files:** the host's CDN for `/_next/static`, images and media (object storage behind a CDN).
2. **Brotli or Gzip compression:** on by default on Vercel and most CDNs. Verify the `content-encoding` header.
3. **Browser caching for static files:** hashed assets get `Cache-Control: public, max-age=31536000, immutable`.
4. **Load balancing across app instances:** automatic on serverless hosts. On a VPS, run at least 2 instances behind a load balancer, with sessions stored in the DB (not in memory).
5. **Remove unused dependencies:** `knip` or `depcheck` in CI. Check bundle size with `@next/bundle-analyzer`.

## Monitoring and testing
1. **Trace slow requests with OpenTelemetry:** `instrumentation.ts` plus spans around DB and provider calls. Alert on p95 regressions.
2. **Real-user performance monitoring:** Core Web Vitals from real visitors (Vercel Speed Insights, PostHog web vitals, or `useReportWebVitals` to your backend).
3. **Test on slow phones and networks:** Chrome DevTools throttling (4× CPU, Slow 4G) and at least one real mid-range Android phone. Many customers browse on budget phones and mobile data.

## Measuring it (Phase 8)
1. **Lighthouse** (mobile, throttled) on home, a category or listing page, a product or booking page, checkout and the admin dashboard: `npx lighthouse <url> --output=json --output-path=lh-home.json --form-factor=mobile`, then `blueprint.mjs ingest-perf <project> lh-home.json --page home`.
2. **Load test on staging** (never production, and only a site you own): `node <skill-dir>/scripts/load-test.mjs <staging-url>/api/health --users 25 --duration 30 --out load.json --i-own-this`, then the busiest real endpoint (product list, search). Record with `ingest-perf`. Raise `--users` to the year-one peak from `decisions.md`.
3. **Score it:** `blueprint.mjs readiness <project> --md` gives the six-check readiness score; `blueprint.mjs gate <project> --launch` fails on any budget missed without a waiver.

A budget that can't be met gets a waiver the owner agrees to, added to `docs/nomsmin/perf-results.json`: `"waivers": [{ "metric": "lcp_ms", "page": "home", "reason": "Hero video the owner wants; poster image shows first", "accepted_by": "owner" }]`.

## Budgets (checked in Phase 8)

| Metric | Budget (p75, mobile) |
| --- | --- |
| Largest Contentful Paint | ≤ 2.5 s |
| Interaction to Next Paint | ≤ 200 ms |
| Cumulative Layout Shift | ≤ 0.1 |
| Storefront JS per route (compressed) | ≤ 170 KB first load |
| API / server action p95 | ≤ 300 ms (excluding provider calls) |
| DB query p95 | ≤ 50 ms |
| Admin list page with 10,000 rows seeded | interactive ≤ 1.5 s on desktop |
| Errors under load (load test on staging) | < 1% |

Lab runs can't measure Interaction to Next Paint, so the gate checks Total Blocking Time ≤ 200 ms instead; real-user monitoring checks INP after launch.

If a budget can't be met, record why in `decisions.md` and as a waiver in `perf-results.json`, with the user's acknowledgement.
