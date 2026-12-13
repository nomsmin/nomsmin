# Performance

Read the matching section in its phase: Back end in Phase 4, Front end in Phase 7, everything in Phase 8. The budgets at the end are what the launch check measures.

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
5. **Move slow tasks to a background job queue:** emails, PDFs, image processing, exports, imports and rules go through pg-boss jobs, not requests.
6. **Fix N+1 queries:** load relations in one query (joins, `inArray`). Log query counts per request in development and fail a test if a list endpoint runs more than a few queries.
7. **Add database indexes for common queries:** every foreign key, plus filter and sort columns on admin lists. Check with `EXPLAIN ANALYZE` on seeded data.
8. **Select only the columns you need:** lists select list columns, never `SELECT *` on wide tables (descriptions, JSONB).
9. **Use connection pooling:** the pooled connection string (PgBouncer, Neon pooler, Supabase pooler) for the app, and the direct connection for migrations. Size the pool for serverless.
10. **Cache frequently accessed data:** `unstable_cache` / `use cache` with tags, revalidated on admin edits (settings, menus, categories, product pages). Use Redis only if needed.
11. **Place servers close to the database:** the app region matches the DB region. Pick the region nearest most of your customers (for South Asia, Singapore or Mumbai are usually closest).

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

If a budget can't be met, record why in `decisions.md` with the user's acknowledgement.
