# Security

Security is built in from Phase 1, not bolted on at the end. Each phase reads its section; Phase 8 walks the whole list, fixes what it finds (see **Find, fix and retest** at the end) and writes `docs/nomsmin/security-report.md`. Each item has a **How** (build it) and a **Check** (prove it).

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
2. **Rate limiting** (and spam protection on public forms: honeypot plus Cloudflare Turnstile verified on the server, `customer-side.md`). How: on login, signup, password reset, 2FA, OTP, contact forms, search, checkout and public APIs. Key by IP plus account; use a Postgres or Redis backed limiter (in-memory doesn't work on serverless). Check: the 11th login attempt in a minute gets 429.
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

## Find, fix and retest

Finding a problem is only half the job. In Phase 8 (and whenever a check fails in an earlier phase), the agent fixes what it can itself, proves the fix, and only hands the user what truly needs them. Each finding goes through this loop:

1. **Find.** Run the checks above and the attack suite (`attack-tests.md`). Give each finding an id (`SEC-01`, `SEC-02`, ...), a severity, where it is (file and line, route, or setting) and the failing check or test.
2. **Rate it.** Use one scale everywhere:
   - **Critical:** anyone can take over accounts, read other people's data, move money or reach secrets right now.
   - **High:** a signed-in user (or a moderator) can reach what they shouldn't, or a missing protection makes a serious attack easy (no rate limit on login, no webhook signature check).
   - **Medium:** a protection is weaker than it should be, but abuse needs extra steps (a missing header, a long session lifetime).
   - **Low:** hardening and tidiness (an unused package, a verbose log line).
3. **Write the test first.** Before changing code, write (or reuse) an automated test that fails because of the finding: the moderator gets 200 instead of 403, user A loads user B's invoice, the 11th login isn't refused. This test is the proof the fix worked and the guard that stops it coming back.
4. **Fix it.** Fix the cause, not the symptom: add the server-side permission check rather than hiding the button, parameterise the query rather than filtering the input. Keep each fix small and in its own commit (`nomsmin: fix SEC-03 - refund permission check`). If one cause produces several findings (a shared helper missing an ownership filter), fix the helper once and link all of them to that commit.
5. **Retest.** Run the failing test (it must pass now), then the **whole** security and attack suite plus the phase's normal tests, because a fix can open a hole elsewhere. Update `security-results.json` with the new result.
6. **Repeat** until nothing critical or high is open. Then run `blueprint.mjs certify`.

**What the agent fixes itself:** every critical and high finding that is a code or config change in the project (permission checks, ownership filters, validation, headers, CSP, rate limits, cookie flags, upload rules, webhook verification, dependency upgrades, removing exposed files and debug routes). Medium and low findings: fix the quick ones in the same pass, and list the rest in the report with a suggested fix.

**Limits that keep the loop safe:**
- Try a fix at most **three times**. If the test still fails, stop, mark the finding `blocked` with what was tried, and ask the user. Never weaken, skip or delete a test to make it pass, and never mark a test `pass` you didn't run.
- A fix that would change behaviour the owner chose (a stricter password rule, logging everyone out, turning off a feature) needs the user's OK first. Explain it in one plain sentence.
- A dependency upgrade that is a major version jump runs the full test suite before and after. If it breaks something, prefer a patched minor version or an override, and say so.
- Never rewrite Git history to remove a leaked secret without asking (it breaks everyone's copies). Rotating the key is what actually fixes it.

**Manual steps (only the user can do these).** Some fixes happen outside the code, in accounts the agent can't and shouldn't reach. The agent never pretends these are done. It lists each one in the report under **Things only you can do**, with exactly where to click, and keeps the finding `waiting on you` until the user confirms. Typical ones:
- **Rotate a leaked key** at the provider (Stripe, the database host, the email provider, any API): create a new key, paste it into the host's environment variables, redeploy, then delete the old key. The agent then retests that the old key no longer works, where it can do so safely.
- Turn on 2FA for the hosting, domain, Git and payment-provider accounts.
- Restrict database network access or enable backups in the host's dashboard.
- Add DNS records (SPF, DKIM, DMARC, CAA) at the domain provider.
- Accept a risk: the user reads the one-sentence explanation and signs it off; it is recorded as `accepted` with their name.

## The security report

`docs/nomsmin/security-report.md` follows `assets/security-report-template.md`. It opens with a **plain-language summary** a non-coder can read in a minute, then the technical detail for developers.

**The score.** Start at 100 and subtract for every finding that is still open (not fixed, not accepted): critical 40, high 20, medium 5, low 1. The score never goes below 0. Accepted risks and `waiting on you` steps are listed, but only open findings cost points, except that a leaked key not yet rotated counts as an open critical. Then give it a light and a verdict:

| Score | Light | Verdict |
| --- | --- | --- |
| 90 to 100 and no open critical or high | Green | Ready to launch |
| 70 to 89, or any open high | Amber | Fix before launch |
| Below 70, or any open critical | Red | Not safe to launch |

The open critical and high rule wins over the number: one open critical is Red even at 95. The summary is written in plain words, without jargon or file paths: the score and light, one sentence on what it means, how many problems were found and fixed, what's left, and the short list of things only the user can do. Say plainly that the score comes from Nomsmin's automated checklist and tests, not an independent audit.

