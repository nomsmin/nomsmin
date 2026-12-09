# SaaS pack

For software products people subscribe to: a web app behind a login, usually team-based, billed by plan and sometimes by usage. This pack adds the SaaS-specific layer on top of Nomsmin's core (auth, roles, subscriptions, payments, admin, security) and usually runs with **multi-tenant mode** (`multi-tenant.md`), because each customer account is a tenant.

The key mental shift: a shop has a **storefront** plus a staff **admin panel**. A SaaS has three surfaces — a **marketing site** (public), the **product app** (what customers pay to use), and your **back-office admin** (how you run the business). Nomsmin already builds the first and third well; this pack builds the product app and the SaaS plumbing.

## Variants

| Variant | What changes |
| --- | --- |
| **Solo SaaS** (one user per account) | No teams; billing is per account; simplest |
| **Team SaaS** (workspaces, invites, seats) | Organizations, member roles, per-seat billing, invitations — the common case |
| **Usage-based SaaS** | Metering, quotas, overage billing on top of (or instead of) seats |
| **Freemium / self-serve** | Free tier, in-app paywalls, trials, upgrade prompts, self-serve signup |
| **Sales-led / enterprise** | Custom plans, SSO/SAML, invoicing instead of cards, audit export |
| **API product** | The product *is* an API; keys, rate limits and usage dashboards are the core |

Ask which fit in Phase 0 and build only those.

## Core modules used
- **Subscription → plans** (Free, Pro, Business…), with billing interval, price, trial, and **entitlements** (what each plan unlocks). Stripe Billing (or the chosen gateway) runs the recurring charges and the customer portal.
- **Multi-tenant → accounts/workspaces** (`multi-tenant.md`): every customer account is a tenant; all product data carries `tenant_id` and is isolated.
- **Roles → two layers:** your staff roles (super admin / admin / support) for the back-office, **and** per-workspace member roles (owner / admin / member / viewer) for customers inside their own account.
- **API keys and webhooks** (core add-on) for the API-product variant.

## Extra tables
- `organization` (= tenant: name, slug, plan, status `trialing`/`active`/`past_due`/`canceled`, trial_ends_at, custom domain, branding)
- `org_membership` (user, org, role, status), `invitation` (org, email, role, token, expires_at, invited_by)
- `plan` (code, name, interval, price, trial_days, is_public), `plan_entitlement` (plan, feature_key, limit — e.g. `projects: 3`, `seats: 5`, `api_calls_per_month: 10000`, or `true/false` for on/off features)
- `subscription` (org, plan, provider_ref, status, current_period_end, seats, cancel_at_period_end), `subscription_item` (for seat and metered items)
- `usage_event` (org, feature_key, quantity, at) and `usage_rollup` (org, feature_key, period, total) for metering
- `entitlement_override` (org, feature_key, limit — for custom deals and comps)
- `api_key` (org, name, prefix, hash, scopes, last_used_at, revoked_at), `api_request_log` (for rate limits and the usage dashboard)
- `onboarding_state` (org or user, steps completed), `feature_flag` + `org_feature_flag` (gradual rollout, per-plan or per-org)
- `audit_log` already in core; SaaS adds **customer-visible** audit (members see their own org's activity) separate from your internal one
- `seat_assignment` if seats are assigned to named members rather than counted

## Features
**Must-have**
1. **Self-serve signup → workspace.** Sign up, create an organization, land in the product, not an empty admin. Start a trial without a card if that's the model.
2. **Teams:** invite by email (pending invitations, resend, revoke), member roles, remove a member, transfer ownership, leave an org, belong to several orgs with a switcher.
3. **The product app shell:** an authenticated app layout (sidebar, org switcher, user menu) separate from both the marketing site and your admin. This is where the product's own features live — Nomsmin builds the shell; the product's features are the site's own domain (another pack, or custom).
4. **Plans and entitlements, enforced on the server.** A `can(org, feature)` / `withinLimit(org, feature)` check gates every gated action and every gated UI element. The limit comes from the plan, with per-org overrides. Hitting a limit shows an upgrade prompt, never a crash.
5. **Billing:** subscribe, upgrade/downgrade with proration, change seats, cancel at period end, resume, update card via the provider's portal, invoices and receipts. Webhooks are verified and idempotent (core payment rules) and drive status changes.
6. **Trial and dunning:** trial countdown, "trial ending" emails, grace period on failed payment, then **read-only mode** (never auto-delete data), with clear recovery.
7. **Usage metering** (if used): record `usage_event`, roll up by period, show usage vs limit in the app, warn near the cap, enforce or meter overage on the server.
8. **Onboarding:** a checklist or guided first-run that drives activation ("create your first X, invite a teammate"), with progress saved.
9. **Account settings:** profile, org settings, members, billing, API keys, danger zone (delete org with confirmation and export first).
10. **Your back-office admin:** all organizations, their plan and status, MRR, trials, churn, usage, impersonate an org (super admin only, logged, see `roles-permissions.md`), grant comps and overrides, handle refunds and support.

**Nice-to-have (Phase 9)**
- SSO / SAML / SCIM for enterprise, custom domains per org, in-product changelog and announcements, referral and affiliate, in-app support chat, product analytics and activation funnels (PostHog), status page, data residency, annual-vs-monthly toggle, coupon and promo codes, white-label branding per org.

## Roles and permissions
Two catalogues, never mixed:
- **Platform (your staff):** `platform_owner`, `platform_admin`, `platform_support` with `orgs:view`, `orgs:impersonate`, `billing:manage`, `entitlements:override`, `refunds:issue`, `platform_metrics:view`.
- **Workspace (customer members):** `owner` (billing, delete org, manage members), `admin` (manage members and most settings, not billing/delete), `member` (use the product), `viewer` (read-only). Scope every product query by `org_id` **and** check the member's workspace role. Billing and member management are owner/admin only; viewers can't write.

A platform support user is never a workspace member; they reach an org only through logged impersonation.

## Admin sections and dashboard tiles
**Back-office:** Organizations, Org detail (plan, usage, members, billing, impersonate, overrides), Plans and entitlements, Subscriptions, Revenue (MRR, ARR, churn, LTV), Usage, Trials, Support, Feature flags, Settings.
Tiles: MRR and change, active vs trialing orgs, new signups, trials converting, churn this month, past-due accounts, orgs near a usage limit, top plans.
**In-product (for the customer org owner):** their usage vs limits, members, billing, recent activity.

## Customer side (the product app)
Marketing site (pricing page generated from the plan table so it never drifts from billing), signup, the app behind login with the org switcher, onboarding, settings, billing portal, API keys and docs (API variant). Pricing, limits and the upgrade path all read the same entitlement source.

## Integrations
Stripe Billing (plans, proration, portal, tax, invoices) or the chosen gateway; email (transactional + lifecycle: welcome, trial ending, payment failed, receipt); product analytics (PostHog) after consent; optional SSO providers (WorkOS, Clerk enterprise) for the enterprise variant.

## Industry risks
| Risk | Guard |
| --- | --- |
| **Tenant data leak** | Risk flag 11: `tenant_id` everywhere, data-access filter, Postgres RLS, cross-tenant tests for every resource (`multi-tenant.md`) |
| Entitlement bypass (paying for Free features) | `can()`/`withinLimit()` checked on the **server** for every gated action; UI gating is cosmetic; tested per plan |
| Billing/webhook drift (access without paying, or paid without access) | Verified idempotent webhooks + reconciliation; subscription status is the single source for access (`payments-events.md`) |
| Seat counting races (over-invite past the seat limit) | Enforce seats in a transaction with a row lock; invitations count toward the limit |
| Trial abuse | Limit trials per email/card/domain; require verification for sensitive actions |
| Invite/role escalation | Invitation tokens are single-use and scoped to a role; a member can't grant a role above their own; owner transfer needs confirmation |
| Orphaned or undeletable org | Ownership transfer, and delete-org exports first then soft-deletes with a recovery window |
| Usage metering gamed or lost | Meter on the server, idempotent usage events, reconcile rollups |

## Demo data recipe
"Flowdesk" (a project-management SaaS), seeded for a convincing pitch:
- 3 plans: Free (1 project, 2 seats), Pro ($19/seat, 20 projects), Business ($49/seat, unlimited), 14-day trial.
- 40 organizations: 18 active paying, 8 trialing, 6 past-due, 8 on Free; MRR that adds up; a churn example.
- Each org with 1–12 members, realistic roles, pending invitations, and usage near or over limits for a few.
- 90 days of signups, trial conversions and usage events so the revenue and funnel tiles look alive.
- Demo logins (role switcher): platform owner, platform support, and an org owner / admin / member / viewer inside one sample org.

## Blueprint starter
**Public:** Home, Pricing (from plans), Signup, Login.
**Product app:** Create org, Onboarding, App home/dashboard, the product's own screens, Members, Invitations, Billing, Usage, API keys (API variant), Org settings, Profile.
**Back-office:** Organizations, Org detail, Plans, Entitlements, Subscriptions, Revenue, Usage, Trials, Feature flags, Support.
Key actions: Sign up, Create org, Invite member, Accept invite, Change role, Start trial, Subscribe, Upgrade/downgrade, Change seats, Cancel, Enforce entitlement, Record usage, Impersonate org (staff), Grant override (staff). Events: `org.created`, `trial.ending`, `subscription.activated`/`.past_due`/`.canceled`, `usage.limit_reached`, `member.invited`/`.joined`.
