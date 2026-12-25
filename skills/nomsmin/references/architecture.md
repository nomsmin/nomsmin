# Architecture: stack, structure, data model

Read in Phase 0 (to draw the data model) and Phase 1 (to lay the foundation). These are defaults. The user's `decisions.md` overrides any of them, and an existing project's choices override them too (see `existing-project.md`).

## Contents
1. Default stack
2. Folder structure
3. Core conventions
4. Core data model
5. Event system
6. Environments, CI/CD, monitoring

## 1. Default stack

Pick boring, well-documented tools. A vibe coder will need to search for help, and popular tools have answers.

| Concern | Default | Why / alternatives |
| --- | --- | --- |
| Framework | Next.js (App Router) + TypeScript, strict mode | Server components keep data and secrets on the server |
| Database | Postgres (Neon, Supabase, or self-hosted) | `timestamptz`, JSONB, row locks, full-text search built in |
| ORM and migrations | Drizzle ORM + drizzle-kit | SQL-first and parameterised by default. Prisma is fine if the project already uses it |
| Auth | Better Auth (email/password, OAuth, `twoFactor`, `admin` plugins) | Self-hosted, own tables in your Postgres. Auth.js or Clerk only if already in use |
| Validation | Zod, one schema shared by form and server | Server validation is the real check, the form only mirrors it |
| UI primitives | base-ui (accessible, unstyled), Tailwind CSS, cva + clsx | Emil's picks. shadcn/ui components are fine on top |
| Tables | TanStack Table + Virtuoso for long lists | Table-first admin screens (the Stripe pattern) |
| Command menu / toasts / OTP | cmdk / Sonner / input-otp | Emil's picks |
| Charts | recharts. Liveline for live streams | Emil's picks |
| Theme | CSS variables in `src/styles/theme.css` (generated via `blueprint.mjs theme-css`), light and dark via `next-themes` | One file for every colour, font, full type scale, radius, space and motion token (`brand-theme.md`) |
| Motion | CSS transitions first, `motion` for springs and layout | Emil's skills decide the details |
| Client state / server state | zustand (rarely needed) / TanStack Query or server components | Prefer server components plus server actions |
| Background jobs | Serverless (Vercel): DB `event_outbox` + authenticated Cron route, or Inngest / Trigger.dev. VPS / Docker: `pg-boss` | `pg-boss` needs a persistent Node worker process; pick the option that matches your host (`deployment-ops.md`) |
| Email | Resend + React Email | Any SMTP provider works. Templates live in the DB (editable in admin) |
| File storage | S3-compatible (Cloudflare R2, S3, Supabase Storage) with signed uploads | Never store uploads on the app server's disk |
| Payments | Stripe. Local gateways: SSLCommerz, bKash; cash on delivery as a manual method | Behind a single `PaymentProvider` interface |
| Errors | Sentry | Source maps uploaded, PII scrubbed |
| Tracing | OpenTelemetry via `instrumentation.ts` | Any OTLP backend |
| Analytics (add-on) | PostHog, loaded after consent | Heatmaps, replays, bot filtering in one tool |
| Tests | Vitest (unit), Playwright (end-to-end) | Permission and pricing logic always get unit tests |
| Env validation | `@t3-oss/env-nextjs` or a Zod schema in `src/env.ts` | Build fails if a required var is missing |

Money is stored as **integer minor units** (cents, poisha) plus a currency code, never as floats.

## 2. Folder structure

```
src/
  app/
    (site)/            # public storefront / marketing pages
    (account)/         # signed-in customer area
    admin/             # admin panel; layout checks session + role on the server
    api/               # route handlers: webhooks, public API, cron endpoints
  modules/             # one folder per domain, each owns its schema, queries, actions, UI
    auth/  users/  roles/  audit/  products/  products-physical/  products-digital/
    products-subscription/  products-booking/  products-course/  products-service/
    categories/  orders/  payments/  coupons/  content/  media/  notifications/
    settings/  events/
  components/          # shared, reusable UI (design system), styled only through tokens
  styles/theme.css     # every design token, light + dark; the only file with raw colours
  lib/
    db/                # drizzle client, schema index, pooling
    auth/              # session helpers, requirePermission()
    env.ts             # validated env
    money.ts  time.ts  audit.ts  events.ts  rate-limit.ts  brand.ts (brand setting + contrast check)
  jobs/                # pg-boss workers
drizzle/               # migrations (committed)
tests/  e2e/
docs/nomsmin/           # Nomsmin project memory
```

Only create module folders for the product types the user chose. Each module exports its server actions and queries. Pages never query the database directly; they call module functions, which run the permission check.

## 3. Core conventions

**The guarded server action.** Every mutation follows the same shape, so a missing check stands out in review:

```ts
export const refundOrder = action
  .permission("orders:refund")          // throws 403 if missing, checked on the server
  .input(z.object({ orderId: z.string(), amount: z.number().int().positive() }))
  .run(async ({ input, actor }) => {
    const result = await refunds.create(input, actor);
    await audit(actor, "orders:refund", { orderId: input.orderId, amount: input.amount });
    return result;
  });
```

Build that small `action` helper in Phase 2 (or use `next-safe-action` with a permission middleware). Route handlers use the same `requirePermission()` helper. Read queries that return private data take the actor and check too.

**Data access layer.** All DB access goes through `src/modules/*/queries.ts`, never from components. This one choke point is where permission checks, `deleted_at IS NULL` filters, and column selection live.

**Stateless servers.** Any copy of the server must be able to answer any request, because serverless hosts start and stop copies all the time and a VPS should run at least two. So nothing that must survive lives in a server's memory or on its disk: sessions, rate-limit counters, caches that must agree, job queues, uploads, the AI box's spend counter. They go in Postgres (or Redis at real scale) and object storage. A module-level `new Map()` is fine for a per-request helper, never as a store. `scan-project` flags in-memory stores and disk writes.

**Soft delete.** Content tables get `deleted_at timestamptz`. A trash bin view restores rows, and a scheduled job purges after N days (a setting).

**Time.** Columns are `timestamptz`, stored in UTC. `lib/time.ts` converts to the site timezone (a setting) for display and for "today" boundaries.

**IDs.** Use UUIDv7 or prefixed IDs (`ord_…`) for anything exposed in URLs. Never sequential IDs in public URLs, which leak volume and invite enumeration.

**Reusable components.** Admin screens are assembled from shared pieces (`DataTable`, `EntityHeader`, `ActionBar`, `FormSection`, `EmptyState`, `StatTile`), not copy-pasted.

**Modern Next.js & Tailwind v4 guardrails.**
- In Next.js 15/16 App Router, `params`, `searchParams`, `cookies()`, and `headers()` are **async** — always `await` them.
- Next.js 16 uses `proxy.ts` (renamed from `middleware.ts`); either way, treat it only as a routing/redirect helper and never as the sole auth boundary.
- Import `"server-only"` in DB clients, payment SDKs, and secret helpers so a client component can never accidentally bundle them.
- In Tailwind CSS v4, map CSS variables from `src/styles/theme.css` inside `@theme inline { ... }` so utility classes (`bg-primary`, `text-text-muted`) stay synced with light/dark mode automatically.
- Standardise action/API results, error boundaries, form handling, and presigned media uploads using `forms-errors-media.md`.

## 4. Core data model

Draw this in `docs/nomsmin/data-model.md` as a Mermaid `erDiagram`, trimmed to what the site needs. Product-type tables appear only for the chosen types.

**Always:**
- `user`, `session`, `account`, `verification`, `two_factor` (managed by Better Auth)
- `user_profile` (display name, phone, locale, `is_special`, `banned_at`, `ban_reason`)
- `role` (`super_admin`, `admin`, `moderator`, `customer`) on the user; `moderator_permission` (user_id, permission)
- `audit_log` (actor_id, action, target_type, target_id, before, after, ip, user_agent, impersonated_by, created_at); append-only
- `setting` (key, value JSONB, updated_by)
- `media` (storage key, mime, size, width, height, blurhash, alt, uploaded_by)
- `notification` (user_id, type, payload, read_at)
- `event_outbox` (see section 5) and `webhook_event` (provider, event_id UNIQUE, payload, processed_at)
- `email_template` (key, subject, body, locale)

**Commerce core** (any site that sells):
- `product` (shared core: name, slug, description, price_minor, currency, status, type, seo_title, seo_description, publish_at, expire_at, deleted_at)
- `product_image`, `product_variant` (if variants), `category` (parent_id for subcategories), `product_category`
- `customer` = `user` with role `customer` plus addresses; don't create a second people table
- `cart`, `cart_item`; `order` (number, status, totals in minor units, currency, placed_at); `order_item` (snapshot of name and price at purchase)
- `payment` (provider, provider_ref, status, amount), `refund`, `invoice` (number sequence per year), `coupon`, `coupon_redemption`

**Per product type** (detail in `products-orders.md`):
- physical: `inventory`, `shipping_zone`, `shipping_rate`, `tax_rule`
- digital: `digital_asset`, `download_grant` (expiring, counted), `licence_key`
- service: `service_request` or booking-lite fields
- subscription: `plan`, `subscription`, `subscription_invoice`
- booking: `bookable_resource`, `availability_rule`, `booking` (with exclusion constraint against double booking)
- course: `course`, `lesson`, `enrolment`, `lesson_progress`, `certificate`

**Content:** `page`, `page_revision`, `post`, `post_revision`, `menu`, `menu_item`, `redirect`, `component_schema_version`.

Index every foreign key and every column used in a `WHERE` or `ORDER BY` on admin lists (status, created_at, email, slug).

## 5. Event system

Business events (`order.placed`, `order.paid`, `order.shipped`, `user.banned`, `stock.low`) are written to `event_outbox` **in the same transaction** as the change that caused them. On serverless hosts (Vercel), an authenticated cron route or Inngest/Trigger.dev drains the outbox with `FOR UPDATE SKIP LOCKED`; on a VPS/container, a `pg-boss` worker does the same. Handlers fan out to send email, adjust stock, notify admins, call outgoing webhooks, or post to WhatsApp (add-on). Handlers are idempotent (they record which events they've already handled), so retries are safe.

Why: if you send the email inside the request and the transaction rolls back, the customer gets a confirmation for an order that doesn't exist. The outbox makes "change + event" atomic.

## 6. Environments, CI/CD, monitoring

See `deployment-ops.md` for the full local Docker setup (`docker-compose.yml` with Postgres + Mailpit), environment isolation, expand–contract zero-downtime migrations, structured logging, health checks, rollback runbook, and domain cutover checklist.

- **Environments:** local, staging, production, each with its own database and keys. Staging uses payment test mode.
- **CI** (GitHub Actions or the host's CI): install, typecheck, lint, raw-colour check, unit tests, build, Playwright smoke tests, `drizzle-kit check`. Block merging on red.
- **Migrations** run as a deploy step, never by hand on production. Each one is reviewed for data loss.
- **Error monitoring:** Sentry in client, server and edge runtimes. Alerts go to the owner's email.
- **Health:** `/api/health` checks DB connectivity. Uptime monitoring pings it.
- **Secrets** live in the host's encrypted env settings, never in the repo.
