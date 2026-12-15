# Gap report: <project name>

scanned: <YYYY-MM-DD>   method: scan-project.mjs + Graphify | scan-project.mjs + manual reading
nomsmin_version: <version>

## Summary
<3 to 5 plain sentences: what the project is, what's solid, the most urgent problems, the decisions needed.>

## Security findings (fix first)
| Severity | Finding | Where | Fix |
| --- | --- | --- | --- |
| high | | | |

## Launch readiness (beyond security)
From `blueprint.mjs readiness <project> --md` (or the scan's readiness section). One line per check, with its score and light, then the findings that cost the most points.

| Check | Score | Light | Top findings |
| --- | --- | --- | --- |
| Grows with traffic | | | |
| Industry standard | | | |
| Fast and smooth | | | |
| Clean code | | | |
| Tested, few bugs | | | |
| Server and database | | | |

## Conflicts: your decision needed
| Conflict | Option A | Option B | Recommendation |
| --- | --- | --- | --- |

## What exists vs what Nomsmin expects
| Area | Status | Where / notes |
| --- | --- | --- |
| Auth | exists-fine / exists-risky / partial / missing / conflict | |
| Roles and moderator permissions | | |
| 2FA for admins | | |
| Server-side permission checks | | |
| Audit logs | | |
| Admin navigation and user profiles | | |
| Products (core + modules) | | |
| Categories | | |
| Orders / customers | | |
| Payments / refunds / invoices | | |
| Coupons | | |
| Posts, pages, page composer, revisions | | |
| Media library | | |
| Notifications / settings / dashboard | | |
| Customer account area | | |
| Email templates | | |
| Soft delete / backups | | |
| Event system | | |
| Env validation / migrations / CI / staging / error monitoring | | |
| Legal pages / technical SEO / accessibility | | |
| Security headers / rate limiting / spam protection on public forms | | |
| Connection pooling, query time limits, indexes on foreign keys | | |
| Pagination, background jobs, outside calls with time limits | | |
| Tests (unit + end-to-end), CI, typecheck and lint | | |
| Analytics with a goal, Search Console, sitemap | | |
| Mobile-friendly admin | | |

## Proposed plan
| Order | Phase | Scope here | Skipped because |
| --- | --- | --- | --- |
| 0.5 | Urgent fixes | | |

## Not verified
<anything the scan couldn't confirm, such as the live database or production config>
