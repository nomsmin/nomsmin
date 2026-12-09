# Launch check (Phase 8)

Nothing new gets built here. This phase proves the site is safe, fast and recoverable before real customers arrive. If the agent supports subagents, the security and performance passes can run in parallel.

## 1. Security pass
- Walk every item in `security.md` and mark it **pass**, **fixed** (with commit) or **accepted risk** (with the user's sign-off).
- Run: `npm audit` (or pnpm/yarn), `gitleaks detect` over full history, `knip`, a security-header check, and the exposed-files probe (`/.env`, `/.git/config`, `/backup.sql`, `/api/debug`).
- Run the protection tests (403s, IDOR, rate limits, XSS payloads, upload rejection, webhook replay).
- If the agent has a built-in security review command or skill, run it over the whole codebase as a second opinion.
- Record the results in `docs/nomsmin/security-results.json` and run `blueprint.mjs certify`; give the owner `certificate.html` and the README badge if it passes (`attack-tests.md`).
- Write `docs/nomsmin/security-report.md`: summary, findings table (severity, location, fix, status), dependency audit result, secret scan result, accepted risks.

## 2. Performance pass
- Measure against the budgets in `performance.md`: Lighthouse (mobile, throttled) on home, category, product, checkout and the admin dashboard; bundle analyzer for first-load JS; `EXPLAIN ANALYZE` on the top admin list queries with seeded data.
- Fix regressions, or record a waiver with reason in `decisions.md`.
- Confirm third-party scripts load after interaction and consent.
- **Contrast and themes:** check every text/background pair from `brand-theme.md` in light and dark (4.5:1 text, 3:1 large text and UI). Screenshot home, product, checkout and the admin dashboard in both themes for the owner.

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

## 5. Admin manual
- Generate `docs/nomsmin/admin-manual.md` from `assets/admin-manual-template.md`, filled with **this site's** sections, roles, enabled modules, shortcuts and settings. Write it for a non-technical owner: short tasks ("How to refund an order"), with where to click.
- Include: how to add staff and set moderator permissions, the 10 most common tasks, what each dashboard alert means, who to contact for what (host, payment provider, email provider), and how backups and restores work.
- Optionally export it to PDF for handover.

## 6. Hand back
Summarise for the user: what passed, what was fixed, accepted risks, budget results, the restore test time, and the remaining steps only they can do (DNS records, provider verifications, legal review of policies).
