# Optional add-ons

Read in Phase 9, and show the short list in setup question 5. Build each chosen add-on as a mini-phase (plan, build, test, commit), one at a time. Every add-on checks permissions on the server and must not break the performance budgets.

## Short list (for the setup question)
Live activity graph · Behaviour analytics · Support chat and unified inbox · Integrations hub (WhatsApp, Messenger, Instagram) · Reviews · Abandoned cart · Bulk actions and copy-as-rule · Log in as user · CSV import/export · Multi-language and multi-currency · GDPR tools (core for EU audiences) · Webhooks and API keys · Feature flags · Approval workflow · PWA and push · Marketing, referral and affiliate · Loyalty points and tiers

## Live activity graph
- A visual feed and graph of what's happening now (orders, signups, carts, chats, admin actions) and who's doing what.
- Built from `event_outbox` / `audit_log` streamed via Server-Sent Events or polling every few seconds. Use Liveline for a live chart, and Virtuoso for the feed.
- **Filtered by role on the server:** moderators only see events in their permitted areas (risk flag 4). Test it.
- Paused when the tab is hidden. Capped history.

## Behaviour analytics
- PostHog (preferred over Hotjar: heatmaps, session replay, funnels, bot filtering and feature flags in one tool, self-hostable or EU cloud).
- Tracks visitor location (coarse), time on products, clicks, heatmaps, session replays, and human vs bot detection.
- **Loads only after consent** (`opt_out_capturing_by_default` until the banner says yes), and after the page is interactive (`lazyOnload`).
- Replays **mask all inputs** by default. Explicitly mask payment fields, passwords, addresses and the admin panel (or don't record admin at all).
- Admin "Analytics" section embeds or links PostHog dashboards. Don't rebuild analytics.

## Support chat and unified inbox
- A pop-up chat bubble on the site (lazy-loaded after interaction or idle). Admins and moderators reply from an inbox in the admin panel.
- Private two-way chat, **encrypted in transit (TLS) and at rest** (DB encryption plus column-level encryption for message bodies with a server-held key). Not end-to-end, so admins can audit.
- `support:reply` is its own permission. Each thread links to the user's profile and orders. Assignment, statuses (open, pending, closed), canned replies, internal notes.
- Real-time via SSE, websockets (a hosted service if serverless), or short polling. Rate-limited, with attachments following the upload rules in `security.md`.
- **Unified inbox:** WhatsApp, Messenger and Instagram messages land in the same inbox via the integrations hub below.

## Integrations hub
- An Integrations page: pick an app, paste keys, switch it on or off. Keys are **stored encrypted** (envelope encryption with a key from env), and only the last 4 characters are ever shown again (risk: leaked keys). Viewing or replacing keys needs `integrations:manage` plus step-up 2FA.
- Integrations are **vetted modules shipped in the codebase**, not arbitrary installable plugins. No uploading code.
- **Event-driven messages:** map events to messages, for example `order.placed` sends a WhatsApp confirmation and `order.shipped` sends tracking. Built as outbox handlers with templates.
- **WhatsApp:** official WhatsApp Business Platform (Cloud API) only. That needs Meta business verification, approved message templates for anything outside the 24-hour customer-service window, and per-message cost. **No unofficial libraries** (they break the terms and get numbers banned). Tell the user about verification lead time.
- **Messenger and Instagram:** the Meta Graph API messaging webhooks, under the same verification.
- **Incoming and outgoing webhooks** for everything else (Zapier/Make-style): see below.

## Reviews and ratings
- Verified-purchase badge, star rating plus text plus photos, a moderation queue (`reviews:moderate`), merchant replies, and spam and profanity filtering. Rendered with `Review` / `AggregateRating` structured data. Sanitise on save and render.

## Abandoned cart recovery
- See `products-orders.md`. Needs email consent; WhatsApp needs explicit opt-in and approved templates.

## Bulk actions and copy-as-rule
- See `admin-panel.md` section 5. Preview, caps, step-up 2FA and undo are mandatory (risk flag 6).

## Log in as user (impersonation)
- See `roles-permissions.md`. Super-admin only, reason, time limit, banner, full logging (risk flag 7).

## CSV import / export
- See `admin-panel.md` section 6. Dry run first, background job, permission-checked, audit-logged, expiring download links.

## Multi-language and multi-currency
- See `customer-side.md`.

## GDPR tools
- Data export (JSON/ZIP of profile, orders, messages, consents), deletion with grace period and anonymisation, consent records, and a cookie banner with real choices. **Core** if any customers are in the EU or UK.

## Webhooks and API keys
- **API keys:** created by admins with scopes (the permission catalogue), shown once, stored hashed, with a prefix to identify them, rate-limited, revocable, last-used tracking.
- **Outgoing webhooks:** subscribe a URL to events. Payloads are signed (HMAC with a per-endpoint secret), retried with backoff, with a delivery log in admin and auto-disable after repeated failures. Block private IP ranges as targets (SSRF).
- **Incoming webhooks:** per-integration endpoints with signature verification and idempotency, like payments.

## Feature flags and maintenance mode
- DB-backed flags (`features:toggle`), cached, optionally per role or percentage. PostHog flags if analytics is on.
- Maintenance mode: a branded page for visitors, with staff still able to log in.

## Approval workflow
- Content or product changes by moderators go to "pending review". Approvers with `content:publish` or `products:publish` approve or reject with comments. Notifications both ways. Revision history keeps the trail.

## PWA and push
- Web app manifest, icons, offline fallback page, install prompt at a sensible moment (not on first visit).
- Web Push with VAPID keys for order updates and admin alerts, opt-in only. iOS needs the PWA installed to the home screen.

## Marketing, referral and affiliate
- Referral codes and links with rewards (coupon or credit) granted on the referee's first **paid** order (server-verified, fraud checks: same device, same payment method). Affiliate dashboard with clicks, conversions and payouts (recorded; payouts done manually or via the provider).
- Newsletter signup synced to an email marketing tool, with double opt-in.

## Loyalty points and tiers
- A points ledger (append-only, like money): earn on paid orders, reverse on refund, expire by rule, redeem at checkout (validated on the server). Tiers (Silver, Gold) computed from rolling spend, which can drive the "special" flag and coupons.
