# What Nomsmin builds

[Back to the README](../README.md)

Nomsmin is an agent skill that plans and builds a whole web system: a Next.js front end, a Postgres database, the back end, and an admin panel with roles, moderator permissions, 2FA and audit logs. It works one tested phase at a time, with security built in from the first phase.

## Four ways to start

The first thing Nomsmin asks is how you want to begin: **decide for me** (three quick questions, then it makes every other choice and you change anything later), **customize now** (logo, colours, fonts with live previews, corner shape, light or dark, and the sections you want, asked one at a time with a default and "skip"), **rebuild or learn from a link**, or **add to a project you already have**. Then it suggests a level.

Before any plan, it gives a **reality check**: what the idea really takes (costs, legal or licensing issues, the hardest part, what to cut from version one) and a verdict. You decide.

| Start | What happens |
| --- | --- |
| From scratch: Basic | Landing pages and simple sites. Phases 0 to 4: 5 quick questions, an instant starter blueprint, a live branded screen on `localhost:3000` in Phase 1, the full security gate at launch. |
| From scratch: Intermediate | Online stores, booking sites and busy content sites. Phases 0 to 6: staff roles with 2FA, orders, refunds, invoices, staging and editable content, then the full launch and attack check. |
| From scratch: Advanced | SaaS products and web apps. All 10 phases, adding impersonation, the page composer, multi-tenant platforms and add-ons. |

Every level keeps all eleven safety rules, and a site can move up a level later without a rewrite.
| Rebuild my site | Give it your existing site (yours or a client's, with permission). It recaptures the look across breakpoints, rebuilds it on the full system, and measures how close the copy is with a pixel-diff. |
| Add to a project | Point it at a repo you already have. It scans, writes a gap report, fixes urgent security holes first, and builds on your existing auth. |
| A quick demo | A clickable system in hours: seeded data, a role switcher and a fake checkout behind a password, built so it upgrades into the real thing without a rewrite. |

## Industry packs

Pick your business type and Nomsmin loads a pack that adds that industry's tables, features, roles, risks, demo data and a blueprint starter. Ready-made packs: SaaS, gym and fitness, salon and spa, clinic, coaching and school, restaurant, and real estate. For any other business, Nomsmin writes a pack for your site in a few minutes.

Building one product for many clients? It can run as a multi-tenant platform with isolated data and per-client branding.

## The build, phase by phase

0. **Plan.** Setup questions, a decisions file, a data model and the blueprint.
1. **Foundation.** Next.js and Postgres, env validation, migrations, the theme file, staging and error monitoring.
2. **Auth and roles.** Login, 2FA for staff, super admin, admin and moderator roles, server-side permission checks, audit log.
3. **Admin shell.** Sidebar, command menu search, dashboard, user list and profiles, your brand applied.
4. **Core features.** Only the modules you sell: physical goods, digital downloads, services, subscriptions, bookings or courses. Categories, orders, customers, coupons.
5. **Payments.** Stripe, SSLCommerz, bKash or cash on delivery. Verified, idempotent webhooks, refunds and invoices.
6. **Website content.** A page composer, menus, drafts, revision history and a branding editor with a contrast check.
7. **Customer side.** Account area, branded emails, legal pages, SEO and an accessibility pass.
8. **Launch check.** Security checklist and attack tests, fixes retested, performance budgets, tested backups and an admin manual for the owner.
9. **Add-ons.** Optional modules, one at a time.

Each phase is tested and committed before the next one starts.

## The blueprint

Before any code, Nomsmin draws the site's wiring diagram in `docs/nomsmin/blueprint.json` and renders it as an interactive page anyone can read. It works offline.

- **Map:** a mind map of the whole site you can drag and zoom, with progress on every branch.
- **Flow:** click a page, button or table and its whole chain lights up: who's allowed, the data it changes and what happens next.
- **Brand:** an interactive brand studio with curated presets, uploadable light/dark logos and favicon, light/dark + status colours with auto dark-palette generation and one-click WCAG 2.2 AA contrast auto-fixing, fonts, fluid `clamp()` type scale (Heading, Medium heading, Small heading, Body 1, Body 2, Paragraph, Caption), live preview, and export to `blueprint.json` or `theme.css`.
- **Roadmap:** every step from idea to a looked-after live site, code and non-code: your goal, accounts in your name, words and photos, the build, checks, launch (analytics, Search Console) and upkeep. Each step says who does it (you or Nomsmin), roughly how long, what it costs, and whether it's a must, recommended, optional or for after launch. Also written to `roadmap.md`.
- **Build plan:** every phase, what it builds and how much is done.
- **Security:** a readiness score, every check in plain words, proof-backed attack-test results, and the launch-readiness score for the six checks beyond security.
- **Maintenance:** a plain-language console logging anything that broke (*who clicked what, when, why it failed, and how it was fixed*), linked straight to the blueprint node and `lessons.md`.

Each phase starts with a build brief cut from the map (`blueprint.mjs slice --phase 4`) and ends with a check against the real code (`blueprint.mjs check --update`), which flags staff actions that never check their permission and pages missing from the map. Graphify reads the generated `blueprint.md`, so the plan and the code end up in one graph.

[Open the live demo](https://nomsmin.github.io/nomsmin/demo/), an example online store called Atishop. Its source is in [`examples/atishop`](../examples/atishop).

## Security

- **Built in.** Every permission is checked on the server, the server decides prices and totals, payment webhooks are verified and idempotent, and secrets never reach the browser.
- **Attack tests.** In Phase 8, an attack-and-API test suite is generated from the blueprint: auth, permissions, IDOR, injection, payments, network and API.
- **Find, fix and retest.** The agent fixes high and critical findings itself, proves each fix with a test, and reruns the whole suite. Anything only you can do, such as rotating a leaked key, is listed as a clear manual step.
- **A report you can read.** `security-report.md` opens with a plain-language summary and a score out of 100 with a Green, Amber or Red verdict, then the technical detail.
- **Certificate.** When the required tests pass and nothing high or critical fails, `blueprint.mjs certify` issues a 90-day certificate page and a README badge, with a fingerprint anyone can re-check (`certify --verify`). It confirms the site's own automated checklist passed. It is not an independent audit or penetration test, and it says so.

## Launch readiness: fast, steady and tested

Safe isn't the same as ready. `blueprint.mjs readiness` scores six checks beyond security, each with its own light:

| Check | What it looks at |
| --- | --- |
| Grows with traffic | Lists with page limits, background jobs for slow work, stateless servers (no files on the server's disk, no rate limits or caches in memory), a load test on staging |
| Industry standard | CI, a health check, automatic rollback when a deploy fails it, error monitoring, error screens, env validation |
| Fast and smooth | Lighthouse budgets (LCP, layout shift, blocking time, JavaScript size), indexes on foreign keys, server components, `next/image` and `next/font` |
| Clean code | TypeScript strict, a linter and typecheck script, data access kept out of pages, no giant files |
| Tested, few bugs | Unit and end-to-end tests, a generated feature test for every page and action, and integration tests against a real throwaway Postgres |
| Server and database | Pooled and sized connections, query time limits, migrations, time limits and circuit breakers on outside calls |

On an existing project the scanner finds these from the code. In Phase 8 the real numbers come in: `load-test.mjs` (zero dependencies, refuses sites that aren't yours unless you confirm), Lighthouse results through `ingest-perf`, and feature tests through `ingest-results --kind features`. `gate --launch` fails on any missed budget the owner hasn't signed off, and on any failing feature test.

## The AI box

The admin dashboard has a box where the owner asks in plain words: "change the homepage headline to Summer sale", "put every jacket 20% off until Sunday", "how many orders this week?". The site does it without anyone touching code (`references/ai-box.md`).

- It can only press buttons the person could press: its tools are the blueprint's staff actions marked `"ai": true`, run as the signed-in person through the same permission check.
- It shows a preview before any change, asks you to type the number for prices, stock, publishing, discounts and big batches, logs every change with the prompt, and undoes it in one click.
- It never touches roles, passwords or 2FA, refunds or payment settings, deleting or banning people, or the audit log. `blueprint.mjs validate` refuses those as tools.
- Your own API key stays on the server, with a monthly spend cap and an hourly limit. Optionally, the same tools work from your own agent through an MCP endpoint.

## Design

**A new design every time.** Nomsmin keeps a style library (`skills/nomsmin/styles/`, [see all 30](https://nomsmin.github.io/nomsmin/styles/)) studied from top Framer templates across 20+ kinds of site. Each style describes how a great site works, never a copy: its colour *pattern* (never colour codes, so your brand colours are always used), shape, type, motion, signature elements, human touches, and every section broken into ingredients (layout, media, type, motion, interaction). For each site, Nomsmin:

1. Writes a one-line **concept** from your business ("a notebook that grows with you").
2. Rolls the **design dice** (`styles.mjs pick`): picks 3 styles that match your site's tags, weighted by user ratings and avoiding what it picked recently.
3. **Invents** the hero and 2 or 3 key sections: each idea borrows ingredients from at least two styles and adds a twist from the concept, then passes five checks (not a copy, works on a phone, fast, readable, respects reduced motion).
4. Shows **3 directions** in the blueprint's Brand tab. You pick, mix, or say "surprise me".
5. Builds one **signature moment** and 2 or 3 **human touches**, and checks the copy against a ban list of AI words ("elevate", "seamless", "unlock").

Your own choices always win: colours, fonts, logo, corner shape, light or dark, and any section you asked for. Rate a design and, with your OK, the rating goes to the Nomsmin team as a pre-filled GitHub issue, so weak styles get fixed or retired. Approved designs can be saved to your own library for your next site, and the dice learn from the directions you pick and how you rate them, on your own computer (`styles.mjs chose`, `rate`, `learned`). Anyone can [add a style](../CONTRIBUTING.md#adding-a-style).

- One theme file for light and dark, fed by your logo, colours and fonts, used by the storefront, admin accent, emails, invoices and icons.
- Every colour pair is contrast-checked, and the branding editor blocks unreadable choices.
- Three motion levels that follow the build level. Basic: CSS-only entrances, scroll reveals, hover and press. Intermediate: springs, add-to-cart and cart drawer, swipeable galleries, shared elements. Advanced: layout animation, drag to reorder, optimistic updates and live data. All of it respects reduced motion and pauses loops off-screen.
- A shared card component.
- A Framer-level visual standard (`visual-design.md`), learned from real Framer templates: a style system to commit to (base, exact opposite, one vivid accent, one shape, display type, a signature element), accent-only borders, two-tone headlines, a hover library and six scroll reveals in the scaffold (`motion.md`), a ban list of AI giveaways, a section pattern library (bento grids, sticky scroll stories, editorial lists, statement heroes), big tight display type, and a screenshot loop (`scripts/screenshot.mjs`) that captures desktop and phone in light and dark so the agent checks and fixes its own design.
- Impeccable and Emil Kowalski's skills own visual direction and motion when installed.

**Review the design before the build (opt-in).** Nomsmin never offers this to beginners, but if you ask, it designs your key pages as mockups first and makes a review page where you click anything and type what's wrong, on desktop or phone (`scripts/design-review.mjs`). It revises in rounds (v1, v2 ...), answers every note in plain words, and builds only from the round you approve, then compares the built pages with it. You can also:

- **Review in Figma.** With Figma's own MCP server connected, the design goes into a Figma file, your Figma comments become the notes, and the agent replies under each one. It needs a Full seat on a paid Figma plan, or the Education plan.
- **Start from the app you already have.** Nomsmin recreates it 1:1 in Figma (or as screenshots) as round 1, so you can mark what to change from there.
- **Split the work between agents.** For example, Gemini CLI does the design rounds and Claude Code builds. A handoff note tells the next agent exactly where to pick up.

## Local by default

bKash, SSLCommerz, cash on delivery, ৳ formatting and Bangla fonts are first-class, alongside Stripe.

## Project memory

Everything Nomsmin decides lives in your project under `docs/nomsmin/`: decisions, progress, data model, blueprint, gap report, security report and admin manual. Any agent, or a new session, picks up where the last one stopped.

## Under the hood

| Part | What it does |
| --- | --- |
| `SKILL.md` | Setup questions, build order, the eleven safety rules |
| `references/` | One file per topic, loaded only in its phase |
| `scan-project.mjs` | Detects framework, auth, ORM, user tables, admin routes, security red flags and readiness findings |
| `load-test.mjs` | Sends many visitors at once to your own staging site and reports p50/p95 and errors |
| `readiness.mjs`, `roadmap.mjs` | The launch-readiness score and the owner's roadmap, used by `blueprint.mjs` |
| `check-companions.mjs` | Finds companion skills across 11 agents and flags overlaps |
| `blueprint.mjs` | `validate`, `render`, `slice`, `check`, `tests`, `certify`, `readiness`, `roadmap`, `ingest-perf` and `gate` |

All scripts are Node 18+ with zero dependencies.

## What Nomsmin is not

- **Not a boilerplate.** It plans and builds inside your repo, for your site.
- **Not a design skill.** Impeccable and Emil Kowalski's skills own the look and feel.
- **Not a hosted service.** Everything runs in your agent and your repo. No account, no telemetry.
- **Not legal or tax advice.** It writes starter policies and tells you to have a professional check them.
