# Risk flags

Read in Phase 0, and re-check the flags named in each phase's checklist (`build-phases.md`). Each flag describes what goes wrong, how to prevent it, and when to check.

| # | Risk | What goes wrong | Prevention | Check in |
| --- | --- | --- | --- | --- |
| 1 | **Scope is huge** | Trying to build everything produces a half-built system that never ships | Modular build: core first, then only the chosen product modules, then add-ons one at a time. Push back gently on "add everything" | Phase 0, 9 |
| 2 | **Product type modules colliding** | Subscriptions, bookings and courses have different payment timing; a naive shared checkout charges the wrong amount or at the wrong time | Each module owns `pricing()`, `onPaid()` and `onRefunded()`; checkout asks per line; mixed carts are split or blocked (`products-orders.md`) | Phase 0, 4, 5 |
| 3 | **Payment webhooks** | Failed or duplicate webhooks mean paid-without-access or double charges | Signature verification, `webhook_event` unique key, row locks, transition checks, reconciliation job; idempotency keys are mandatory (`payments-events.md`) | Phase 5, 8 |
| 4 | **Permission leaks** | Activity graph, global search and CSV export show data the user's role shouldn't see | Every query takes the actor and filters on the server; tests for moderator search, export and graph | Phase 2, 3, 9 |
| 5 | **Page composer breaking pages** | Changing a component schema crashes old pages | Versioned block schemas with migrations, and a validated render with fallback (`content.md`) | Phase 6 |
| 6 | **Copy-as-rule on users** | A bulk rule mass-bans or mass-promotes by mistake | Mandatory preview with counts, staff excluded by default, caps per run, step-up 2FA, undo log (`admin-panel.md`) | Phase 9 |
| 7 | **Impersonation** | Silent abuse of "log in as user" | Super-admin only, typed reason, time-limited, visible banner, every request logged with `impersonated_by`, sensitive actions blocked (`roles-permissions.md`) | Phase 2, 9 |
| 8 | **Existing-project conflicts** | Two auth systems or two user tables, the classic disaster | Scan first, write the gap report, and **stop and ask** instead of merging (`existing-project.md`) | Phase 0, every phase |
| 9 | **Companion skills fighting** | Two design skills give opposite advice; the UI flip-flops | Fixed precedence (SKILL.md "When guidance conflicts"), one design source wins, overlaps disabled (`companion-skills.md`) | Phase 0, 3 |
| 10 | **Analytics vs speed** | Tracking, replay and chat widgets slow the site and break privacy law | Load late (after interactive) and only after consent; mask sensitive fields; measure against the budgets (`addons.md`, `performance.md`) | Phase 9, 8 |
| 11 | **Tenant data leak** (platforms) | One client sees another client's data | `tenant_id` on every row, filtered in the data access layer, plus Postgres row-level security; cross-tenant tests for every resource (`multi-tenant.md`) | Phase 1, 8 |
| 12 | **Rebuild from a site that isn't the user's** | Copying a third party's content or brand | Rebuild mode is for the user's own or an authorized site only; for sites they just like, learn patterns and build original (`site-rebuild.md`) | Phase 0 |

When a flag applies to this site, write it in `decisions.md` under "Risks to watch" with one line on how this build avoids it.
