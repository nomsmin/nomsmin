# Security

Security is built in from Phase 1, not bolted on at the end. Each phase reads its section; Phase 8 walks the whole list and writes `docs/nomsmin/security-report.md`. Each item has a **How** (build it) and a **Check** (prove it).

## Auth and access
1. **Proper authentication.** How: Better Auth (or the existing system), with email verification and no home-made crypto. Check: unverified accounts can't buy digital goods or reach the account area, if the owner wants that.
2. **Hash passwords.** How: the auth library's hashing (scrypt, argon2id or bcrypt); never store or log plain passwords. Check: grep the DB dump and logs for a test password.
3. **Secure session cookies.** How: `HttpOnly`, `Secure`, `SameSite=Lax` (Strict for admin if workable), short admin session lifetime, rotate the session ID on login and privilege change. Check: inspect cookies in the browser.
4. **CSRF protection.** How: Server Actions check Origin against Host for you. For cookie-authenticated route handlers that mutate, verify Origin and use SameSite cookies or a CSRF token. Webhooks use signatures instead. Check: a cross-origin POST to a mutating route handler is rejected.
5. **Password-reset links that expire.** How: single-use, hashed token, an hour or less, invalidated on use and on password change; the response is the same whether or not the email exists. Check: reusing a link fails, and an expired link fails.
6. **Lock down admin routes.** How: server-side role plus permission check in every admin action and query, 2FA required, rate-limited login (`roles-permissions.md`). Check: a customer session calling an admin action directly gets 403.

## Data and input
1. **Secure the database.** How: not publicly reachable, or IP-restricted with TLS required. The app user has least privilege (no superuser, and ideally no `DROP`). Separate DBs per environment. Encrypted backups. Check: connecting from an unknown IP fails.
2. **Parameterised queries.** How: Drizzle or Prisma query builders. Raw SQL only via tagged templates (`sql\`…${value}\``), never string concatenation. Check: grep for `sql.raw(` and string-built queries, and review each one.
3. **Server-side form validation.** How: the same Zod schema validates on the server in every action, rejecting unknown fields to stop mass-assignment of `role`, `price` and similar. Check: posting `role=admin` to a profile update does nothing.
4. **XSS protection.** How: React escapes by default. No `dangerouslySetInnerHTML` without sanitising (DOMPurify / `sanitize-html`) rich text on save **and** render. A strict CSP. Check: save `<img src=x onerror=alert(1)>` in a product description and a review; nothing executes.
5. **Restrict file upload types and sizes.** How: allow-list MIME types by sniffing content, cap size, randomise stored names, keep private files in private buckets, serve user uploads from a separate domain, and no SVG unless sanitised. Check: upload a `.php` renamed to `.jpg`, and a 50 MB file; both are rejected.
6. **Verify prices and payments on the server.** How: `payments-events.md` (server totals, verified webhooks, idempotency). Check: tamper with the client price in a request; the charge uses the server price.

## Secrets
1. **Hide API keys from the browser.** How: only `NEXT_PUBLIC_*` vars reach the client, and secret clients are only imported in server files (use the `server-only` package). Check: search the built `.next/static` for key prefixes (`sk_`, `whsec_`, the DB URL).
2. **Check environment variables.** How: the `src/env.ts` schema fails the build on missing or invalid values. Production has no test keys and staging has no live keys. Check: the build fails with a missing var.
3. **Scan Git history for leaked secrets.** How: run `gitleaks detect` (or `trufflehog git file://.`) over the full history, and add a pre-commit or CI secret scan. Check: a clean report in `security-report.md`.
4. **Revoke and replace compromised keys.** How: if anything was ever committed or exposed, **rotate it at the provider** (removing it from git is not enough, because history and forks keep it). Document the rotation in the report. Check: the old key no longer works.

## Network and config
1. **Enforce HTTPS.** How: the host's HTTPS plus a redirect, and HSTS (`max-age=63072000; includeSubDomains; preload` once the owner is sure). Check: an `http://` request redirects.
2. **Rate limiting.** How: on login, signup, password reset, 2FA, OTP, contact forms, search, checkout and public APIs. Key by IP plus account; use a Postgres or Redis backed limiter (in-memory doesn't work on serverless). Check: the 11th login attempt in a minute gets 429.
3. **Strict CORS settings.** How: no `Access-Control-Allow-Origin: *` on credentialed endpoints. Allow-list origins for the public API only. Check: a request from an unlisted origin is refused.
4. **Security headers.** How: in `next.config` `headers()` or middleware/proxy:
   - `Content-Security-Policy` (nonce-based for scripts; `frame-ancestors 'none'` or `'self'`)
   - `Strict-Transport-Security`
   - `X-Content-Type-Options: nosniff`
   - `Referrer-Policy: strict-origin-when-cross-origin`
   - `Permissions-Policy` (camera, microphone and geolocation off unless used)

   Check: securityheaders.com or `curl -I` shows them all.
5. **Disable debug mode in production.** How: production builds only, no verbose error pages, no stack traces in API responses, source maps uploaded to the error monitor but not served publicly (unless intended), and debug/test routes removed. Check: force an error in production; the response is generic.
6. **Check for exposed files.** How: nothing sensitive in `public/`, no `.env`, `.git` or backups reachable, and `robots.txt` isn't relied on for secrecy. Check: request `/.env`, `/.git/config`, `/backup.sql` and `/api/debug`; all return 404.

## Dependencies
1. **Update vulnerable dependencies.** How: `npm audit` / `pnpm audit` in CI, plus Dependabot or Renovate. Fix high and critical before launch. Check: the audit report is in `security-report.md`.
2. **Remove unused packages.** How: `knip` or `depcheck`. Fewer packages means less attack surface. Check: a clean `knip` run.

## Monitoring and review
1. **Log and monitor suspicious activity.** How: audit log for admin actions, plus security events (failed logins, 2FA failures, rate-limit hits, permission denials, webhook signature failures, impersonation). Alert the owner on spikes. Never log passwords, tokens, full card data or 2FA secrets. Check: trigger 20 failed logins and see the alert.
2. **Run a full security review.** How: in Phase 8, walk this file top to bottom. If the agent has a security-review command or skill, run it too. Check: every item is marked pass, fixed or accepted risk.
3. **Test the protections.** How: automated tests for the checks above (403s, rate limits, XSS payloads, upload rejection, webhook replay, IDOR such as user A reading user B's order). Check: they run in CI.
4. **Report findings and fixes.** How: `docs/nomsmin/security-report.md` lists each finding with severity, where it is, how it was fixed (commit), and the remaining accepted risks with the user's sign-off. Check: no open high or critical items at launch.

## The checks people forget (IDOR and friends)
- Every URL with an ID: can another user, or a lower role, load it by changing the ID? Test it for orders, invoices, downloads, bookings, certificates (only the public verification page is public), chat threads and media.
- Every export, search and bulk endpoint: filtered by permission on the server?
- Every "public" form: rate-limited and validated?
