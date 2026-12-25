# Admin panel: navigation, sections, dashboard, data operations

Read in Phase 3 (shell, navigation, dashboard, users), then dip back in for each section as it gets built in Phases 4 to 7.

## Contents
1. Design principles (from Shopify, Stripe and Linear)
2. Navigation: anywhere to anywhere
3. Sections
4. Dashboard
5. User profile actions and copy-as-rule
6. Data and operations
7. Details that are often missed

## 1. Design principles

- **Design around the ten things admins do most**, not around every feature. For a store that's usually: check today's orders, fulfil an order, answer a customer, refund, edit a product, restock, create a coupon, publish a post, find a user, check sales. Put these one click away. Ask the user which ten matter if it isn't obvious.
- **Shopify:** a collapsible sidebar with search, notifications and the store switcher in it. Actions sit next to the thing being edited, not in a far-away toolbar. Let admins pin their most-used tools to cut clutter.
- **Stripe:** table-first screens for anything record-heavy (orders, customers, payments). Click a row to open a detail page, with filters and saved views at the top.
- **Linear:** minimal navigation for focused tools. Keyboard first, with the command menu as the fastest path everywhere.
- **Don't rebuild services.** Analytics, email sending and payments are integrations, not features you build.
- **Mobile-friendly admin.** The owner will check orders on a phone. Tables collapse to cards, and primary actions stay reachable with a thumb.

## 2. Navigation: anywhere to anywhere

- Every entity has a stable URL (`/admin/users/usr_…`, `/admin/orders/ord_…`). Deep links work, and the back button works.
- From the user list, open a profile; from the profile, go **next / previous user** in the same filtered list (keep the list's filter in the URL); from a profile, jump to any of their orders; from an order, jump back to the user.
- Breadcrumbs on every detail page. Lists remember their scroll, filter and sort when you come back.
- **Global search in the command menu (⌘K / Ctrl+K):** searches users (name, email, phone), orders (number), products (name, SKU) and pages, and offers actions ("Create coupon", "Go to settings"). Results are filtered **on the server** by the actor's permissions. Show keyboard hints next to items.
- Recent items and pinned tools in the sidebar.

## 3. Sections

Core sections are built in the phase noted. Optional ones (marked add-on) come in Phase 9 only if chosen.

| Section | Phase | Notes |
| --- | --- | --- |
| Overview and statistics | 3 | See section 4 |
| Roles and staff | 2 to 3 | Staff list, invite, moderator checklist, promotion suggestion |
| Customers / users | 3 | Table, profile, actions, activity log |
| Products | 4 | Core plus chosen type modules |
| Categories and subcategories | 4 | Tree with drag to reorder (dnd kit) |
| Orders | 4 | Status pipeline, fulfilment, notes, timeline |
| Coupons | 4 | Code, type, limits, dates, usage |
| Payments and refunds | 5 | Linked to provider dashboards, never storing card data |
| Invoices | 5 | Sequential numbering, PDF, resend |
| Posts and pages | 6 | Page composer, drafts, revisions, scheduling |
| Media library | 6 | Upload limits, alt text, usage tracking, BlurHash |
| Reviews and ratings moderation | add-on | Queue, approve or reject, reply |
| Notifications | 3 | Admin alerts (low stock, failed payment, new chat) |
| Support chat inbox | add-on | See `addons.md` |
| Analytics | add-on | See `addons.md` |
| AI box | 3 | Top of the dashboard: ask in plain words, preview, apply, undo. Only the tools marked `"ai": true`. See `ai-box.md` |
| Audit logs | 2 | Filter by actor, action, target, date; export needs `audit:view` |
| Settings | 1 to 3 | Store details, timezone, currency, branding, email, tax, shipping, legal |

## 4. Dashboard

- **AI box** (when `ai_box.enabled`): one input above the tiles, with recent prompts and change cards (`ai-box.md`).
- **Tiles:** today's sales, sales over the last 7 days (with change vs the previous 7), new users, new orders, pending fulfilment, alerts (low stock, failed payments, webhook errors). Use tabular numbers, and NumberFlow for animated counts if motion fits.
- "Today" is computed in the **site timezone** from UTC timestamps.
- Every tile links to the filtered list behind it.
- **Live activity graph** (add-on): see `addons.md`. It's filtered by permission on the server, so moderators only see their own areas.
- Empty states that teach ("No orders yet. Share your store link"), not blank boxes.
- Queries for tiles are aggregated in SQL and cached for 30 to 60 seconds. Never load all orders into JS to sum them.

## 5. User profile actions and copy-as-rule

**Profile layout:** header (name, email, role, badges for special, banned or 2FA), tabs for Details, Purchases, Activity, Notes. Actions in the header:
- **Ban / unban** (`users:ban`): needs a reason, revokes all sessions, audit-logged. Can't target staff above your role.
- **Message** (`users:message`): an email or in-app notification from a template.
- **Grant or remove access** (`users:grant_access`): to a digital product, course or subscription, without an order. Needs a reason.
- **Mark special / regular** (`users:mark_special`): a VIP flag that can drive coupons or rules.

**Copy-as-rule:** after acting on one user, offer "Save these actions as a rule". A rule is: conditions (for example "spent over ৳10,000 and no orders in 90 days") plus actions (mark special, send message, grant coupon).
- Applying a rule **always shows a preview first**: the exact count and a sample of affected users, with staff excluded by default.
- It runs as a background job in batches. Each run is recorded so it can be **undone** (store before values per user).
- Rules that ban or change roles need `rules:apply` plus step-up 2FA, and a hard cap per run (a setting).
- Never auto-run rules on a schedule unless the user explicitly turns that on per rule.

## 6. Data and operations

- **Bulk actions** on every table (select page, select all matching). Each bulk action is permission-checked per item on the server, previewed, and undoable where possible.
- **Saved table views:** filters, columns and sort saved per admin, shareable within the team.
- **Soft delete with trash bin:** restore within N days (setting); purge is a super-admin action or a scheduled job.
- **CSV import / export:** imports validate every row with the same Zod schema, show a dry-run report, then run as a job. Exports are permission-checked, run as a job, go out as an expiring download link, and are audit-logged. Exports must not include password hashes, tokens or 2FA secrets.
- **Backups and restore:** use the database host's point-in-time recovery plus a nightly logical dump to separate storage. Restoring is documented and tested in Phase 8.
- **Email templates:** editable in admin with variables and a preview, per locale.
- **Multi-language and multi-currency** (optional): see `customer-side.md`.
- **GDPR tools:** customers can download their data (JSON or ZIP) and request deletion (anonymise orders, delete personal data, keep legally required invoices). Core if there's an EU audience.
- **Webhooks and API keys** (add-on): see `addons.md`.
- **Maintenance mode and feature flags:** maintenance mode shows a branded page to visitors while staff can still log in. Feature flags are simple DB-backed booleans per feature; use a service only if needed.

## 7. Details that are often missed

- Store times in UTC and show them in local time. The dashboard's "today" must match the site's timezone.
- A redirects and 404 manager (Phase 6), so renamed pages keep their links and SEO. Log 404s and suggest redirects.
- Customer-facing site search (Phase 7).
- Email deliverability: SPF, DKIM, DMARC. Give the owner the exact DNS records to add.
- Bangla and other scripts: fonts that cover the script (for example Noto Sans Bengali, Hind Siliguri), `Intl.NumberFormat("bn-BD", { style: "currency", currency: "BDT" })` for ৳, and Bangla digits where the owner wants them.
- Auto-generated admin manual per site for client handover (Phase 8, `assets/admin-manual-template.md`).
