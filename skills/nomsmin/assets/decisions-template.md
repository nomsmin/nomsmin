# Nomsmin decisions: <site name>

nomsmin_version: <from SKILL.md metadata.version>
created: <YYYY-MM-DD>
start_mode: scratch | rebuild | existing | demo
track: basic | intermediate | advanced
pack: none | gym | salon-spa | clinic | coaching-school | restaurant | real-estate | saas | custom
multi_tenant: false | true

> Answers marked (assumed) were defaults chosen without the user's input. Revisit them any time.

## The site
- **What and who for:**
- **Business type / pack:**
- **Sells or manages (enabled product modules):** physical / digital / service / subscription / booking / course / content-only
- **Customers located in:**
- **Currency:**   **Locale(s):**   **Site timezone:**   (times stored in UTC)
- **GDPR tools:** core | optional
- **Payment methods:**
- **Hosting:**   **Database:**   **Background jobs:** (serverless outbox cron / Inngest / Trigger.dev | pg-boss on VPS)
- **First super admin:**   **Expected staff:**
- **Year-one scale:** products / orders per day / visitors per month

## Brand and typography (synced with blueprint.json brand)
- **Brand / design source:** (Brand tab in blueprint.html, Impeccable DESIGN.md, brand kit, or "set in Phase 3")
- **Logos:** light logo · dark logo · favicon
- **Theme mode:** auto (follow device) | light only | dark only | auto + toggle
- **Colours (light & dark, contrast checked):** primary · accent · background · surface · text · muted · border · status tokens
- **Fonts:** display (headings) · body · mono (must cover the site's scripts, e.g. Bengali)
- **Type scale:**
  - Heading (`h1`): size / weight / line-height
  - Medium heading (`h2`): size / weight / line-height
  - Small heading (`h3`): size / weight / line-height
  - Body 1 (`body1`): size / weight / line-height
  - Body 2 (`body2`): size / weight / line-height
  - Paragraph (`paragraph`): size / weight / line-height
  - Caption (`caption`): size / weight / line-height
- **Shape & motion:** radius (sm/md/lg) · motion feel (crisp / smooth / reduced)
- **Admin theme:** neutral base + brand accent (default) | fully branded

## Stack (defaults from architecture.md unless changed)
| Concern | Choice | Why it differs from the default (if it does) |
| --- | --- | --- |
| Framework | Next.js App Router + TypeScript | |
| ORM | Drizzle | |
| Auth | Better Auth | |
| Jobs / Outbox | Serverless Cron + DB outbox (Vercel) or pg-boss (VPS) | |
| Email | Resend | |
| Storage | S3-compatible (Cloudflare R2 / S3) | |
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
