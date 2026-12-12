# Security report: <site name>

checked: <YYYY-MM-DD>   target: <staging URL>   nomsmin_version: <version>

## In plain words

**Security score: <0 to 100> / 100 (<Green | Amber | Red>): <Ready to launch | Fix before launch | Not safe to launch>**

<One or two sentences a non-coder can follow. Example: "We tried to break into the site the way an attacker would. We found 6 problems, fixed all 6 and tested each fix again. Nothing serious is left open.">

- **Found:** <n> problems (<n> serious, <n> minor)
- **Fixed and retested:** <n>
- **Still open:** <n> (<what they are, in one short line each, or "none">)
- **Risks you chose to accept:** <n> (listed below)
- **Certificate:** <issued, valid until YYYY-MM-DD | not issued yet, because ...>

### Things only you can do
<Steps that happen in your own accounts, which the agent can't reach. Each says exactly where to go and what to click. Write "Nothing, you're all set." if empty.>

1. [ ] <e.g. Replace the Stripe secret key that was once saved in the code: Stripe dashboard > Developers > API keys > Roll key. Paste the new key into Vercel > Settings > Environment Variables as STRIPE_SECRET_KEY, redeploy, then tell me so I can check the old key no longer works.>
2. [ ] <e.g. Turn on two-step login for your Vercel, GitHub and Stripe accounts.>

*This score comes from Nomsmin's automated checklist and tests on your own staging site. It is not an independent security audit.*

---

## Details (for developers)

### How the score was worked out
Start at 100, subtract for each finding still open: critical 40, high 20, medium 5, low 1 (never below 0). An unrotated leaked key counts as an open critical. Green needs 90 or more and no open critical or high; any open critical is Red. See `security.md`, The security report.

| Severity | Found | Fixed | Accepted | Waiting on you | Open |
| --- | --- | --- | --- | --- | --- |
| Critical | | | | | |
| High | | | | | |
| Medium | | | | | |
| Low | | | | | |

### Findings
Status is one of: `fixed` (retested and passing), `accepted` (signed off), `waiting on you` (a manual step above), `blocked` (three fix attempts failed; counts as open), `open`.

| Id | Severity | Finding | Where | Failing test | Fix (commit) | Retest | Status |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SEC-01 | high | | | | | pass | fixed |

### Dependency audit
<`npm audit` summary before and after: high and critical counts, packages upgraded, anything left and why.>

### Secret scan
<`gitleaks` result over the full history. For each hit: what it was, whether it was rotated (manual step above), and the retest that the old key no longer works.>

### Headers, exposed files and config
<Security header check result, exposed-file probe results, debug mode off, HTTPS and HSTS.>

### Attack and API tests
<Where the tests live, how many ran, link to `security-results.json`, certify result.>

### Accepted risks
| Risk | Why accepted | Signed off by | Date |
| --- | --- | --- | --- |
