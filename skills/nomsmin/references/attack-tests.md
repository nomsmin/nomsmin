# Attack and API test suite

Read in Phase 8 (the launch check), and re-run whenever auth, permissions, payments or a new API endpoint change. This is the "try to break it" pass. It turns the `security.md` checklist into **automated tests that attack the running app**, plus a structured API test pass, and ends in a SHIP / DO-NOT-SHIP verdict written to `docs/nomsmin/security-report.md`.

Nomsmin's job is to build a system that holds up to real abuse, so these tests run on **your own staging deployment with your own accounts**, never against anyone else's site, and never as a service to attack a third party.

## How it's driven
- Generate most cases **from the blueprint**: every `action` with a `requires` link becomes "a user without that permission is rejected"; every page with `access: user` or `staff` becomes "a signed-out or wrong-role request is rejected"; every `reads`/`writes` on a per-user resource becomes an ownership (IDOR) test. A helper can emit a checklist from `blueprint.json`; the agent writes the actual tests.
- Use the installed skills where they fit: **security-review** and **security-scan** (ECC) for reading the code and the agent config, **browser-qa** and **e2e-testing** for driving the app, **verification-loop** for the build/type/lint/test/secret gate. Nomsmin's safety rules decide pass or fail.
- If the agent can run subagents, run the sections in parallel.

## 1. Authentication
- Login rate limiting trips (e.g. 11th try in a minute → 429); lockout and backoff work.
- Password reset tokens are single-use and expire; a used or old link fails; the response is identical whether or not the email exists (no account enumeration).
- Session cookies are `HttpOnly`, `Secure`, `SameSite`; the session id rotates on login and on privilege change; logout and "sign out everywhere" kill the session server-side.
- 2FA is required for staff before `/admin`; step-up is required for sensitive actions; backup codes are single-use.
- Email verification can't be skipped where it gates access.

## 2. Authorization (the big one)
- **Role matrix:** every role against every permission, allowed vs denied, matches the catalogue (`roles-permissions.md`).
- **Direct calls:** a moderator (or a signed-out client) calling an admin-only server action or route **directly**, not through the UI, gets 403. Hiding the button is not enough.
- **IDOR:** user A cannot read or change user B's order, invoice, booking, download, message, profile or uploaded file by changing an id in the URL or body. Test each per-user resource.
- **Admin-protects-admin:** an admin cannot edit, ban, demote or delete an admin or super admin; the last super admin cannot be removed.
- **Scoped data:** global search, CSV export, reports and the activity graph never return rows outside the actor's permissions or (packs) their branch/assigned scope.
- **Multi-tenant** (if applicable): every cross-tenant request returns 404; a raw query with no tenant context returns zero rows (RLS). See `multi-tenant.md`.
- **Mass assignment:** posting `role=admin`, `price=1`, `tenantId=…`, `isVerified=true` to an update endpoint changes nothing it shouldn't; unknown fields are rejected.

## 3. Input and injection
- **SQL injection:** payloads in search, filters, ids and JSON bodies don't change query behaviour (parameterised everywhere; grep for string-built SQL and review each).
- **XSS:** stored payloads (`<img src=x onerror=…>`, `<script>`) in product descriptions, reviews, chat, profile fields and page-composer blocks never execute; rich text is sanitised on save and render; a strict CSP is set.
- **File upload:** wrong type by content (a script renamed `.jpg`), oversize, SVG with script, path traversal in the name, and a zip bomb are all rejected; uploads are served from a separate origin / private bucket.
- **SSRF:** any URL the server fetches (webhook targets, image-by-url, integrations) blocks private IP ranges and metadata endpoints.
- **Redirects:** no open redirect via `?next=` or `returnTo`.

## 4. Payments and money
- Server computes every total; a tampered client price is ignored.
- Webhook signature verification rejects a forged event; the same event delivered twice changes state once (idempotency); an out-of-order event (refund before paid) is handled safely.
- A failed payment never grants access; a refund revokes it; a double-submitted payment creates one charge.
- Coupons, credits and loyalty points can't go negative or be replayed; concurrent "last item" purchases oversell nothing (DB lock).

## 5. Network and config
- Security headers present (CSP, HSTS, X-Content-Type-Options, Referrer-Policy, Permissions-Policy); verify with a header check.
- HTTPS enforced; no mixed content.
- CORS is not wildcard on credentialed endpoints.
- Debug off in production; errors return generic messages, no stack traces; source maps not served unless intended.
- Exposed-file probe: `/.env`, `/.git/config`, `/backup.sql`, `/api/debug`, `/.well-known/` as expected → no secrets reachable.
- Rate limiting on every public write and expensive read.

## 6. Secrets and dependencies
- `gitleaks`/trufflehog over full history: clean, or every hit rotated.
- No secret in the client bundle (grep built `.next/static` for key prefixes and the DB URL).
- `npm audit` (or pnpm/yarn): no unfixed high/critical; `knip` for unused packages.
- `security-scan` (ECC) over the agent config folder (if present): no risky hooks or MCP config.

## 7. API pass (for every endpoint and public API)
- Each endpoint: authn required where it should be, authz enforced, input validated (reject unknown fields, wrong types, huge payloads), correct status codes, pagination capped, errors don't leak internals.
- API keys (if present): scoped, hashed at rest, rate-limited, revocable, last-used tracked; a revoked key is rejected.
- Idempotency on all money-moving and "submit once" endpoints.
- Contract check (`contract-first` / ECC) if there's an OpenAPI or typed contract: responses match it.

## Record results and certify

Generate a runnable test skeleton pre-tagged with every required blueprint ID, run your Vitest or Playwright suite with JSON output, and ingest the real report directly into `docs/nomsmin/security-results.json` (which binds the test evidence and current Git commit SHA so the certificate reflects real execution):

```bash
node <skill-dir>/scripts/blueprint.mjs scaffold-tests <project-dir> --out tests/security/blueprint-attack.spec.ts
# run tests with --reporter=json, then:
node <skill-dir>/scripts/blueprint.mjs ingest-results <project-dir> <report.json> --target https://staging.example.com
```

Each entry in `docs/nomsmin/security-results.json` uses the ids `blueprint.mjs tests` prints (`authz.<action>`, `verify.<endpoint>`, `idor.<table>`) plus general checks:

```json
{ "tool": "Nomsmin attack suite", "target": "https://staging.example.com", "ran_at": "2026-12-09T10:00:00Z",
  "checks": [ { "id": "authz.action.order.refund", "title": "Refund needs payments:refund", "category": "authorization",
                "severity": "high", "status": "pass", "evidence": "tests/security/authz.spec.ts" } ] }
```

`category` is one of `auth`, `authorization`, `idor`, `injection`, `payments`, `network`, `secrets`, `api`. `status` is `pass`, `fail`, `accepted` (needs an `accepted_by` naming who signed off) or `todo`. Record only results you actually ran; never mark a test `pass` you didn't run.

Then run `blueprint.mjs certify <project-dir>`. It issues a certificate **only** when the blueprint validates, every staff action has a permission, every required test id passed (or is an accepted risk), every category has a passing test, and nothing high or critical fails. It writes `certificate.json`, a shareable `certificate.html`, and `security-badge.svg` for the README, all valid for 90 days. The certificate carries a fingerprint of the blueprint and the results, so `certify --verify` detects any later edit. Tell the user plainly what it means: their own automated checklist passed, not an independent audit. The rendered `blueprint.html` shows all of this in its Security tab.

## Verdict and report
Write `docs/nomsmin/security-report.md`: each finding with severity, location, the failing test, the fix (commit) and status, plus the dependency audit and secret-scan results and any accepted risks (with the user's sign-off). **DO-NOT-SHIP** if any high or critical item is open. Don't stop at reporting: fix each high and critical finding and retest it with the loop in `security.md` (Find, fix and retest), and put the plain-language summary and score at the top of the report. These tests live in CI so a later change can't quietly reopen a hole.
