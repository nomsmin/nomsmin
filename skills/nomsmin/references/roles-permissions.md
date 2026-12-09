# Roles and permissions

Read in Phase 2. Also re-read whenever you add an admin feature, because every new feature needs a permission.

## The four roles

| Role | Can do | Cannot do |
| --- | --- | --- |
| **Super admin** | Everything, including managing admins, impersonation, deleting data permanently, billing, integrations keys | Nothing is off-limits, but everything is logged |
| **Admin** | Almost everything: products, orders, refunds, customers, content, settings, moderators | Create, edit, ban, demote or delete admins and super admins; impersonate; view full integration keys |
| **Moderator** | Only the permissions ticked on their checklist | Anything not ticked; anything about other staff |
| **Customer** | Their own account, orders and data | Anything in `/admin` |

There must always be at least one super admin. Block demoting or deleting the last one, in the database layer and not just the UI.

## Permission catalogue

Permissions are `resource:action` strings. Admins implicitly hold all except the ones marked **SA** (super admin only). Moderators hold only what's ticked. Generate the catalogue from code (one `permissions.ts` file), not the database, so a typo fails the build.

```
dashboard:view          analytics:view
users:view              users:edit           users:ban          users:message
users:grant_access      users:mark_special   users:export
staff:manage_moderators staff:manage_admins (SA)  staff:impersonate (SA)
products:view           products:create      products:edit      products:delete    products:publish
categories:manage       inventory:edit
orders:view             orders:edit          orders:fulfil      orders:cancel
payments:view           payments:refund      invoices:view
coupons:view            coupons:manage
content:view            content:edit         content:publish    media:manage
reviews:moderate        support:reply        notifications:send
settings:view           settings:edit        integrations:manage (SA for viewing keys)
audit:view              data:import          data:export        data:purge (SA)
rules:create            rules:apply          features:toggle    backups:manage (SA)
```

Only add catalogue entries for modules that exist. Courses add `courses:manage` and `certificates:issue`, bookings add `bookings:manage`, and so on.

The default moderator template ("basics like posts, coupons and product updates") ticks `content:view`, `content:edit`, `coupons:view`, `coupons:manage`, `products:view` and `products:edit`. Admins can change it.

## The moderator checklist screen

- On a moderator's profile: permissions grouped by area, each with a one-line description of what it allows, toggled individually. Only admins and super admins see this.
- Changes take effect immediately (permissions are read per request, not cached in the session cookie) and are written to the audit log with before and after.
- **Promotion suggestion:** when a moderator holds every permission an admin has, show a banner: "This moderator has every permission. Promote to admin?" Only a super admin can confirm. It is never automatic, and the promotion itself is audit-logged.

## Enforcement (where the checks live)

1. **Server actions and route handlers:** `requirePermission(actor, "x:y")` first thing, via the guarded `action` helper.
2. **Data access layer:** read queries for private data take the actor. List queries filter to what the actor may see; for example, a moderator with only `content:*` gets no users from global search.
3. **Admin layout:** the `/admin` layout redirects non-staff on the server. This is a convenience, not the security boundary.
4. **UI:** hide what the user can't use, to reduce clutter. This is cosmetic only.
5. **Rule:** "admin cannot modify admins or super admins" is checked against the **target's** role, inside the action, not just by hiding buttons.

Middleware or `proxy.ts` can redirect, but it isn't enough on its own: middleware bypasses have happened in the past, and server actions are callable directly. Check inside every action.

## 2FA for staff

- TOTP (authenticator app) with backup codes. Use `input-otp` with `autocomplete="one-time-code"` for the code field.
- Staff can't reach `/admin` until 2FA is set up. Enforce this on the server per request (session must be 2FA-verified).
- Re-verify (step-up) before sensitive actions: changing roles, viewing integration keys, impersonating, exporting all users, purging data.

## Impersonation ("log in as user")

- Super admin only (`staff:impersonate`). It needs a typed reason, and it's capped at 30 minutes or a configurable limit.
- Show a persistent banner: "You are viewing as <name>. End session". You can't impersonate staff accounts.
- Every request made while impersonating records `impersonated_by` in the audit log. Payment actions and password, email or 2FA changes are blocked while impersonating.

## Tests that must exist

- A table-driven test over every role and every permission: allowed vs denied matches the catalogue.
- An admin trying to ban or demote an admin or super admin gets 403.
- A moderator without `users:export` calling the export endpoint directly gets 403.
- Global search as a moderator never returns entities outside their permissions.
- The last super admin can't be demoted or deleted.
- Impersonation writes `impersonated_by` and expires on time.
