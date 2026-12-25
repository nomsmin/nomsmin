# Launch check (Phase 8)

Nothing new gets built here. This phase proves the site is safe, fast and recoverable before real customers arrive. If the agent supports subagents, the security and performance passes can run in parallel.

## 1. Security pass
- Walk every item in `security.md` and mark it **pass**, **fixed** (with commit) or **accepted risk** (with the user's sign-off).
- Run: `npm audit` (or pnpm/yarn), `gitleaks detect` over full history, `knip`, a security-header check, and the exposed-files probe (`/.env`, `/.git/config`, `/backup.sql`, `/api/debug`).
- Run the protection tests (403s, IDOR, rate limits, XSS payloads, upload rejection, webhook replay).
- If the agent has a built-in security review command or skill, run it over the whole codebase as a second opinion.
- **Fix, then retest.** For every critical and high finding, run the find, fix and retest loop in `security.md`: a failing test first, a small fix in its own commit, then the failing test and the whole suite again. Repeat until nothing critical or high is open. Fix quick medium and low findings in the same pass. Anything that needs the user (rotating a leaked key at the provider, turning on 2FA on their accounts, DNS records) becomes a manual step, never a silent "done".
- Record the final results in `docs/nomsmin/security-results.json` and run `blueprint.mjs certify`; give the owner `certificate.html` and the README badge if it passes (`attack-tests.md`).
- Write `docs/nomsmin/security-report.md` from `assets/security-report-template.md`: a plain-language summary with the score, light and verdict at the top (`security.md`, The security report), then the findings table (id, severity, location, failing test, fix commit, retest result, status), dependency audit result, secret scan result, things only the user can do, and accepted risks.

## 2. Performance pass
- Measure against the budgets in `performance.md`: Lighthouse (mobile, throttled) on home, category, product, checkout and the admin dashboard; bundle analyzer for first-load JS; `EXPLAIN ANALYZE` on the top admin list queries with seeded data.
- Fix regressions, or record a waiver with reason in `decisions.md`.
- Confirm third-party scripts load after interaction and consent.
- **Contrast and themes:** check every text/background pair from `brand-theme.md` in light and dark (4.5:1 text, 3:1 large text and UI). Screenshot home, product, checkout and the admin dashboard in both themes for the owner.

- **Load test on staging:** `scripts/load-test.mjs` against the health check and the busiest endpoint, at the year-one peak from `decisions.md` (`performance.md`, Measuring it). Record with `ingest-perf`.
- **Database connections:** pooled URL in production, pool sized for the host, `statement_timeout` set, retries only where safe (`performance.md`, Database connections).

## 2b. Feature tests and readiness
- `blueprint.mjs scaffold-tests <project> --kind features` writes one happy-path test per page and action. Make each one real (Playwright for pages, Vitest for actions), run them with a JSON reporter, and record with `ingest-results --kind features`. Every test must pass.
- `blueprint.mjs scaffold-tests <project> --kind integration` writes tests that run each action that saves data against a **real, throwaway Postgres** (Docker or Testcontainers locally, a `postgres` service container in CI, `TEST_DATABASE_URL`), with the migrations applied, never the live database. They catch what mocks miss: constraints, permissions in queries, transactions that roll back. `gate --launch` needs them passing.
- If the AI box is on: `scaffold-tests --kind ai` and make every test real (`ai-box.md`).
- Run `blueprint.mjs readiness <project> --md` and paste its table into `security-report.md` under the security score, so the owner sees both: safe, and ready.

## 2c. Content and real-world checks
- **No placeholders:** search the built pages and the database for "lorem", "ipsum", "your headline", "example.com", "TODO", sample products and demo customers. Anything found is replaced or removed before launch.
- **No broken links:** crawl the staging site (every menu, footer and in-page link, including legal pages) and fix every 404. A short Playwright test that visits each sitemap URL and follows its links is enough.
- **Real devices:** ask the owner to try the main task on Safari on an iPhone, Chrome on a cheap Android phone, Firefox, and Safari on a Mac, and list what to check (menu, forms, checkout or booking, dark mode). Record what they found.
- **Three-person test (recommended):** the owner watches three people try the main task without help and notes where they hesitate.
- **Spam protection** on every public form, verified on the server (`customer-side.md`).
- **Analytics** is live after consent and the goal event fires once for a real test action (`customer-side.md`).

## 3. Reliability
- **Backups:** point-in-time recovery is enabled at the DB host, plus a nightly logical dump to separate storage, encrypted. **Do a test restore** into a scratch database and record how long it took.
- **Error monitoring:** alerts reach the owner. The release is tagged.
- **Uptime monitor** on `/api/health`.
- **Jobs:** the queue is running in production, failed jobs surface on the dashboard, and payment reconciliation is scheduled.
- **Email:** SPF, DKIM and DMARC records are verified (use a mail-tester-style check), and test emails land in the inbox, not spam.

## 4. Go-live switches
- Production env vars set, with live payment keys (the user pastes them) and production webhook endpoints registered with each provider. Run one real low-value transaction, then refund it.
- Debug off, test routes removed, seed and demo data removed (or clearly marked), and `robots.txt` allowing indexing (it was blocked on staging).
- Domain, HTTPS, HSTS, redirects from www or apex.
- The first super admin has 2FA set up, with backup codes stored safely by the owner.
- **Accounts in the owner's name:** the domain (auto-renew, registrar lock, 2FA), hosting, database, payment provider, email provider and GitHub all belong to the owner's own account, not the developer's or a tool's. If any doesn't, list it as a step only the user can do.
- **After go-live:** the owner verifies the site in Google Search Console and Bing Webmaster Tools and submits the sitemap (`customer-side.md`). Run `blueprint.mjs gate <project> --certified --launch` one last time.

## 5. Admin manual
- Generate `docs/nomsmin/admin-manual.md` from `assets/admin-manual-template.md`, filled with **this site's** sections, roles, enabled modules, shortcuts and settings. Write it for a non-technical owner: short tasks ("How to refund an order"), with where to click.
- Include: how to add staff and set moderator permissions, the 10 most common tasks, what each dashboard alert means, who to contact for what (host, payment provider, email provider), how backups and restores work, and the **upkeep schedule** (weekly, monthly, every 3 months, yearly) from the template.
- Turn on Renovate or Dependabot in the repository so dependency updates arrive as pull requests the tests check.
- Optionally export it to PDF for handover.

## 6. Hand back
Summarise for the user: the security score and verdict, the launch-readiness score, what passed, what was found and fixed (and retested), accepted risks, budget and load-test results, the restore test time, and the remaining steps only they can do (rotating any leaked keys, DNS records, provider verifications, legal review of policies, Search Console). Run `blueprint.mjs roadmap` and point them to the **After launch** part of the Roadmap tab.
