# Products, categories, orders, customers, coupons

Read in Phase 4. Build the shared product core first, then **only** the type modules the user chose in setup question 2.

## Product core (every type)

One `product` table holds what every product has: name, slug, description (rich text), price in minor units plus currency, status (`draft`, `scheduled`, `active`, `archived`), `type`, images, categories, SEO fields (`seo_title`, `seo_description`, `og_image`), `publish_at`, `expire_at`, `deleted_at`. Each type module adds its own table keyed by `product_id`. Don't add nullable type columns to the core.

- **Admin form** = core sections plus a section contributed by the type module. Build `ProductForm` from reusable `FormSection` components, so adding a module adds a section rather than editing a giant form.
- **Scheduled publish and expiry:** a job flips status at `publish_at` and `expire_at` (UTC). The same pattern applies to categories and posts.
- **Variants** (size, colour) only when the user needs them. Each variant has its own SKU, price override and stock.
- **Slugs** are unique. Renaming creates a redirect automatically (see `content.md`).

## Type modules

| Type | Adds | Payment timing | Access granted |
| --- | --- | --- | --- |
| **Physical** | Inventory per variant, weight and dimensions, shipping zones and rates, tax rules, low-stock threshold | Charge at checkout | Ships after payment; status pipeline: paid, packed, shipped, delivered |
| **Digital** | Files in private storage, download grants (expiring signed URLs, download count limit), optional licence keys | Charge at checkout | On `order.paid`; revoked on refund |
| **Service** | Description of deliverables, optional intake form, optional scheduling | Full or deposit at checkout | Creates a service request for staff |
| **Subscription** | Plans (interval, price, trial), renewals, dunning (retry failed renewals), cancel at period end, proration rules | Recurring; provider-managed (Stripe Billing) where possible | While status is `active` or `trialing`; ends after grace period on failed renewal |
| **Booking** | Resources (person, room), availability rules, slot length, buffer, capacity, timezone-aware calendar, cancellation window | Full, deposit, or pay on arrival | Booking confirmed on payment; slot held for N minutes during checkout |
| **Course** | Courses, lessons, drip schedule, enrolment, progress, quizzes (optional), **certificates** (PDF with verification URL) | One-off or via subscription | Enrolment on `order.paid`; certificate on completion |

### Why the modules must not share a naive checkout (risk flag 2)

They charge at different times. A subscription renews monthly, a booking may take a 20% deposit with the rest paid on arrival, and a course may be covered by a subscription instead of an order. One shared "charge the cart total and mark paid" checkout charges wrongly the moment two types meet in one cart. Instead:

- Each module implements `pricing(item)` (what to charge now, what later) and `onPaid(item)` / `onRefunded(item)` (what access to grant or revoke).
- Checkout asks each line's module what to charge **now**, and builds the payment from that.
- If a cart mixes a subscription with one-off items, either split it into two payments or block it with a clear message. Ask the user which they prefer and record it in `decisions.md`.

### Physical extras
- **Inventory:** decrement in the same transaction as order placement, using `SELECT … FOR UPDATE` or an atomic `UPDATE … SET stock = stock - $1 WHERE stock >= $1`, to stop overselling. Release it on cancellation or payment failure.
- **Low-stock alerts:** an event when stock crosses the threshold, which notifies admins with `inventory:edit`.
- **Shipping zones:** country or region lists with rates (flat, weight-based, free-over-X). In Bangladesh it's common to split "inside Dhaka" and "outside Dhaka".
- **Tax rules:** per zone, inclusive or exclusive, computed on the server. Say clearly that the owner should confirm rates with an accountant.

### Booking extras
- Prevent double booking in the database: a Postgres exclusion constraint on `(resource_id, tstzrange(start, end))` with `&&`. App-level checks alone race.
- Store slots in UTC. Display in the customer's timezone and the business's timezone.

### Course extras
- **Certificates:** generated on completion with name, course, date and a unique ID. There's a public `/certificates/<id>` verification page, and admins can revoke.

## Categories and subcategories
- `category.parent_id` gives a tree. Limit depth to 3 unless the user needs more. Admin drag-to-reorder (dnd kit), SEO fields, scheduled publish.
- A product can be in several categories. Category pages paginate and filter on the server.

## Orders
- `order.number` is human-friendly and sequential per store (`#1042`); the primary key is a non-guessable ID.
- `order_item` snapshots name, SKU and unit price at purchase time. Editing a product never changes past orders.
- Statuses: `pending_payment`, `paid`, `processing`, `shipped`, `delivered`, `completed`, `cancelled`, `refunded`, `partially_refunded`. Transitions are explicit functions with permission checks, each writing an event and a timeline entry.
- An order detail page shows a timeline (placed, paid, emails sent, status changes, notes), the customer link, payments and refunds, and fulfilment.
- **Cash on delivery:** the order is `processing` with payment `pending`, and staff mark it paid on delivery (`payments:view` plus `orders:fulfil`). This is audit-logged.

## Customers
- A customer is a `user` with role `customer`. There's no separate customers table, which avoids the two-user-tables disaster.
- Addresses table, order history, lifetime value (computed and cached), tags, notes, special flag.

## Coupons
- Types: percentage, fixed amount, free shipping. Limits: total uses, per-customer uses, minimum order, product or category scope, start and end dates, first-order only.
- **Validated and applied on the server** at checkout, inside the order transaction. A `coupon_redemption` row is written with a unique constraint enforcing per-customer limits, so it holds even under races.

## Abandoned cart recovery (add-on)
- Carts are persisted for signed-in users and for guests who entered an email. A job finds carts idle for N hours and sends a reminder email (or WhatsApp with consent) with a restore link. It stops when the cart converts. Opt-out is respected.

## Performance notes for this phase
- Admin lists are paginated on the server (cursor-based for large tables) and select only the columns they show.
- Index `product(status, publish_at)`, `product(slug)`, `order(created_at)`, `order(status)`, `order(user_id)`, and every foreign key.
- Avoid N+1 queries: load order items with orders in one query (a join or `inArray`), never in a loop.
- Seed 10,000 products and orders in staging and check list pages stay under the budgets in `performance.md`.
