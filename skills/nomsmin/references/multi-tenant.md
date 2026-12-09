# Multi-client platforms (multi-tenant)

Read when one system will serve **many client businesses**, such as one gym platform used by 30 gyms, or one salon booking system sold to many salons. The setup question "one site, or one platform for many clients?" decides this. If you're unsure, start with one site per client (simpler, safer) and move to a platform once three or more clients want the same thing.

## Choose the shape

| Shape | When | Trade-off |
| --- | --- | --- |
| **One deployment per client** (the default) | Agencies building a handful of client sites; clients want custom features | Full isolation and simple code; each client is its own Nomsmin project, but updates must be rolled out to each |
| **One multi-tenant platform** | Same product for many businesses; self-serve signup; you charge clients monthly | One codebase and database; tenant isolation becomes the most important security property you have |

Everything below is for the multi-tenant shape.

## Tenancy model
- `tenant` table: name, slug, plan, status, branding (the brand setting from `brand-theme.md`), timezone, currency, locale, custom domain.
- **Every tenant-owned table has `tenant_id`** (not null, indexed, first column in composite indexes). Global tables (the plan catalogue, platform settings) don't.
- **Users and tenants:** a `tenant_membership` table (user, tenant, role) lets one person belong to several tenants, for example a trainer who works at two gyms. Roles and moderator permissions are per tenant.
- **Platform staff are separate:** a `platform_role` table (`platform_owner`, `platform_support`) with its own permissions. Tenant super admins can never reach platform screens.

## Isolation: three layers, all required
1. **Request:** resolve the tenant from the subdomain (`irontemple.yourapp.com`) or custom domain at the edge. Load it on the server, check the user's membership in it, and put it in the request context. Never trust a `tenantId` sent by the browser.
2. **Data access layer:** every query function takes the tenant from context and adds `tenant_id = $tenant`. List, search, export, report and job code paths all go through it.
3. **Database:** Postgres **row-level security** on tenant tables, with a policy `tenant_id = current_setting('app.tenant_id')::uuid`. The app sets it per transaction with `SET LOCAL app.tenant_id = …`, and the app's database role isn't the table owner (owners bypass RLS). This catches the query someone forgot to filter.

Background jobs and webhooks carry `tenant_id` in their payload and set the same context before touching data.

## Per-tenant features
- **Branding:** logo, colours, fonts and email sender name per tenant, through the brand setting and theme tokens (`brand-theme.md`).
- **Custom domains:** the tenant adds a domain, verifies it with a DNS record, and the host provisions TLS (for example through the host's domains API). Map domain to tenant at the edge.
- **Packs per tenant:** a gym platform uses the gym pack for every tenant; feature flags per tenant switch pack add-ons on or off.
- **Data export and deletion per tenant** (GDPR and offboarding), and tenant-level backups or point-in-time export.

## Billing tenants (you get paid)
- Plans with limits (branches, members, staff seats, SMS credits). Usage is metered by jobs, and limits are enforced on the server with a clear upgrade prompt.
- Subscription billing per tenant through the gateway. On failed payment: grace period, then read-only mode (never delete data automatically).
- The platform dashboard shows MRR, tenants by plan, trials, churn and usage.

## Onboarding
A self-serve signup wizard: business name, slug, timezone, currency, first branch, brand colours and logo, plan or trial. Then seed starter data from the pack (default plans, sample classes) and send a guided checklist.

## Support and impersonation
Platform support may "view as tenant admin" only with a reason, a time limit, a visible banner and an audit entry in **both** the platform log and the tenant's log (`roles-permissions.md`, impersonation rules). Tenants can see when support accessed their account.

## Tests that must exist
- **Cross-tenant tests for every resource:** a user of tenant A requesting tenant B's IDs (orders, members, files, exports, search) gets 404.
- RLS test: a raw query without `app.tenant_id` set returns zero rows.
- Jobs and webhooks for tenant A never touch tenant B's rows.
- Custom domain for tenant A can't serve tenant B's session.
- Platform screens reject tenant super admins.

## Risk flag 11: tenant data leak
The worst incident a platform can have. Add it to `decisions.md` under "Risks to watch" for every multi-tenant build, and include the cross-tenant tests in the attack suite (`attack-tests.md`).
