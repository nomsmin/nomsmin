# Nomsmin decisions: <site name>

nomsmin_version: <from SKILL.md metadata.version>
created: <YYYY-MM-DD>
mode: new | existing

> Answers marked (assumed) were defaults chosen without the user's input. Revisit them any time.

## The site
- **What and who for:**
- **Sells (enabled product modules):** physical / digital / service / subscription / booking / course / none
- **Customers located in:**
- **Currency:**   **Locale(s):**   **Site timezone:**   (times stored in UTC)
- **GDPR tools:** core | optional
- **Payment methods:**
- **Hosting:**   **Database:**
- **Brand / design source:** (Impeccable DESIGN.md, brand kit, or "set in Phase 3")
- **Theme mode:** auto (follow device) | light only | dark only | auto + toggle
- **Brand colours:** primary · accent · neutral (light and dark values; contrast checked)
- **Fonts:** display · body (must cover the site's scripts, e.g. Bengali)
- **Admin theme:** neutral base + brand accent (default) | fully branded
- **First super admin:**   **Expected staff:**
- **Year-one scale:** products / orders per day / visitors per month

## Stack (defaults from architecture.md unless changed)
| Concern | Choice | Why it differs from the default (if it does) |
| --- | --- | --- |
| Framework | Next.js App Router + TypeScript | |
| ORM | Drizzle | |
| Auth | Better Auth | |
| Jobs | pg-boss | |
| Email | Resend | |
| Storage | | |
| Errors | Sentry | |

## Add-ons
- **Now:**
- **Later (Phase 9):**

## Mixed-cart policy
(only if subscriptions or bookings are sold alongside other types: split payments | block mixed carts)

## Companion skills
- Installed:
- Declined / missing:
- Design source of truth:

## Risks to watch
| Flag | Applies because | How this build avoids it |
| --- | --- | --- |

## Accepted risks
| Date | Safety rule affected | What the user chose | Their reason |
| --- | --- | --- | --- |

## Change log
- <date>: <decision changed and why>
