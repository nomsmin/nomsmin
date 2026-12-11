<p align="center">
  <img src="docs/assets/banner.svg" alt="Nomsmin: build the whole system, not just the pretty part" width="100%">
</p>

<p align="center">
  <a href="#quickstart">Quickstart</a> ·
  <a href="https://nomsmin.github.io/nomsmin/demo/">Live demo</a> ·
  <a href="#the-blueprint">Blueprint</a> ·
  <a href="skills/nomsmin/SKILL.md">The skill</a> ·
  <a href="examples/rupa-silver">Example</a> ·
  <a href="ROADMAP.md">Roadmap</a> ·
  <a href="CONTRIBUTING.md">Contributing</a>
</p>

<p align="center">
  <img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-2c56c9">
  <img alt="Version 0.8.0" src="https://img.shields.io/badge/version-0.8.0-2c56c9">
  <img alt="Works with 11 agents" src="https://img.shields.io/badge/works%20with-11%20agents-0d8487">
  <img alt="Node 18+" src="https://img.shields.io/badge/node-18%2B-4a6b23">
</p>

<!-- Demo GIF goes here: record a run from "I want a shop" to the blueprint, save as docs/assets/demo.gif -->

## Nomsmin makes your agent build the whole website, not just the homepage.

> Formerly **Nodmin**. Same skill, new name from v0.6.0; old `docs/nodmin/` projects keep working.

Coding agents are great at the pretty part. They're much worse at the parts that make a site work for real: the admin panel, roles and permissions, payments that can't double-charge, and security that holds when someone pokes at it.

**Nomsmin is an agent skill that plans and builds the whole system**: a Next.js front end, a Postgres database, the back end, and a real admin panel with roles, moderator permissions, 2FA and audit logs. It works one tested phase at a time, and security is built in from the first phase.

If Impeccable makes your site look right, Nomsmin makes it work right.

**From "I want a shop" to a working, secure system.**

| | Step | Example |
| --- | --- | --- |
| 01 | Describe the site | *"I sell handmade jewellery and PDF patterns in Dhaka. Me and two helpers will run it."* |
| 02 | Approve the plan | 9 quick questions, a decisions file, a data model, and a **visual blueprint** of every page and connection |
| 03 | Build phase by phase | Each phase is tested and committed before the next. The blueprint turns green as it's built |

<table align="center">
  <tr>
    <td align="center" rowspan="2"><b>Works<br>with</b></td>
    <td align="center">Claude Code</td><td align="center">Codex</td><td align="center">Cursor</td><td align="center">Gemini CLI</td><td align="center">OpenCode</td><td align="center">Copilot CLI</td>
  </tr>
  <tr>
    <td align="center">Pi</td><td align="center">Hermes</td><td align="center">Grok Build</td><td align="center">Kimi Code</td><td align="center">OpenClaw</td><td align="center"><i>+ any Agent Skills reader</i></td>
  </tr>
</table>

<p align="center"><i>If it reads a SKILL.md, it runs Nomsmin.</i></p>

## Four ways to start

The first thing Nomsmin asks is how you want to begin:

| Start | What happens |
| --- | --- |
| **From scratch** | Answer a few questions, approve the blueprint, build phase by phase. |
| **Rebuild my site** | Give Nomsmin your existing site (yours or a client's). It recaptures the look, layout, CSS and motion across breakpoints, rebuilds it on the full system, and measures how close the copy is with a pixel-diff. |
| **Add to a project** | Point it at a repo you already have. It scans, writes a gap report, fixes urgent security holes first, and builds on your existing auth. |
| **A quick demo** | A convincing, clickable system in hours — seeded data, a role switcher, fake checkout, behind a password — built so it upgrades into the real thing without a rewrite. |

## Knows your industry

Pick your business type and Nomsmin loads a **pack** that adds that industry's tables, features, roles, risks, demo data and a blueprint starter — so you get check-ins and memberships for a gym, or a kitchen display and delivery zones for a restaurant, not a generic shell.

Ready-made: **SaaS, gym and fitness, salon and spa, clinic, coaching and school, restaurant, real estate.** No pack for your niche? Nomsmin writes one for your site in a few minutes. Building one product for many clients? It can run as a **multi-tenant platform** with isolated data and per-client branding.

## Nomsmin is right for you if

- ✅ You're a **vibe coder or designer** who wants a real product, not a demo
- ✅ You need an **admin panel** where you and your team manage products, orders and customers
- ✅ You want **helpers with limited access**, and you want to know who did what
- ✅ You take **payments** and can't afford double charges or "paid but got nothing"
- ✅ You have an **existing site** and want to know what's missing or unsafe
- ✅ You sell in **Bangladesh** or similar markets: bKash, SSLCommerz, cash on delivery, ৳ and Bangla
- ✅ You use **more than one coding agent** and want the same playbook in all of them

## The five pillars

| Pillar | What it covers |
| --- | --- |
| **Plan and blueprint**: decide before you code | Setup questions with defaults · decisions file · data model · a visual map of every page, button, permission, table and email · per-phase build briefs |
| **Admin and roles**: run the business | Super admin, admin and moderator roles · moderator permission checklist · 2FA for staff · audit log · go from any page to any user and back · command-menu search |
| **Security built in**: from phase one | Every permission checked on the server · prices decided by the server · verified, idempotent payment webhooks · secrets kept out of the browser · full security review before launch |
| **Brand and theme**: look like you | One theme file for light and dark · your logo, colours and fonts everywhere · admin accent · contrast-checked branding editor |
| **Industry packs**: speak your trade | Gym, salon, clinic, school, restaurant, real estate and more · or a pack written for your niche · single site or multi-client platform |
| **Proof it's safe**: try to break it | An attack-and-API suite generated from your blueprint · auth, permission, IDOR, injection, payment and API tests · a SHIP / DO-NOT-SHIP verdict |
| **Ship and hand over**: keep it running | Performance budgets · tested backups · plain-language admin manual for the owner · versioned updates that never break a working site |

## The blueprint

Before any code, Nomsmin draws the site's wiring diagram in `docs/nomsmin/blueprint.json` and renders it as an **interactive workspace anyone can read**, like opening a board in a design tool. It works offline; just double-click it.

- **Map:** a clean mind map of the whole site on a canvas you drag and zoom. Every branch shows a progress ring and how much is done, and folds open when you need detail.
- **Outline and details panels:** an outline of every section with its progress on the left, plain-English details of whatever you click on the right. Both collapse (`[` and `]`).
- **Flow:** click anything (a page, a button, a table) and its whole chain lights up: the page, the button, who's allowed, the data it changes, and what happens next.
- **Build plan:** every phase, what it builds, and how much is done.
- **Security:** a readiness score, every check in plain words, and the attack-test results.

### Security certificate

When the attack-and-API tests pass, `blueprint.mjs certify` issues a **90-day Nomsmin security certificate**: a shareable certificate page and a README badge, with a fingerprint so anyone can re-check it (`certify --verify`). It's only issued when every test the blueprint requires was run and nothing high or critical fails. It certifies that the site's own automated checklist passed, which is a strong signal for clients, but it isn't an independent audit or penetration test, and it says so.

Then the agent builds from it. Each phase starts with a build brief cut from the map (`blueprint.mjs slice --phase 4`) and ends with a check against the real code (`blueprint.mjs check --update`). The check flags staff actions that never check their permission, pages that aren't on the map, and anything marked built that doesn't exist. Graphify reads the generated `blueprint.md`, so the plan and the code end up in one queryable graph.

**[Open the live demo →](https://nomsmin.github.io/nomsmin/demo/)** (an example jewellery shop's blueprint; click "How it connects", then "Refund order"). The source is in [`examples/rupa-silver`](examples/rupa-silver).

<!-- Screenshot goes here: docs/assets/blueprint.png (the "How it connects" view with an action selected) -->

## Features

<table>
<tr>
<td align="center" width="33%"><h3>🗺️ Visual blueprint</h3>Every page, button, permission and data flow on one map anyone can read, kept in sync with the code.</td>
<td align="center" width="33%"><h3>🔐 Roles that hold</h3>Super admin, admin, moderators with a permission checklist. Checked on the server for every action.</td>
<td align="center" width="33%"><h3>🛡️ Security from day one</h3>2FA for staff, audit logs, rate limits, security headers, secret scanning and a launch review.</td>
</tr>
<tr>
<td align="center"><h3>🛒 Only what you sell</h3>Physical, digital, services, subscriptions, bookings or courses. Only the modules you pick get built.</td>
<td align="center"><h3>💸 Payments that can't double-charge</h3>Server-side totals, idempotency keys, verified webhooks and a reconciliation job.</td>
<td align="center"><h3>🧭 An admin that goes anywhere</h3>From any order to its customer and back, with Ctrl+K search filtered by permission.</td>
</tr>
<tr>
<td align="center"><h3>🔎 Existing-project audit</h3>Scans your codebase, writes a gap report, fixes urgent holes first, and never adds a second auth system.</td>
<td align="center"><h3>🧩 Companion skills, no fighting</h3>Detects Impeccable, Emil Kowalski's skills and Graphify, and decides who owns what.</td>
<td align="center"><h3>📦 Any agent</h3>A plain Agent Skills folder with dependency-free Node scripts and one installer for every agent.</td>
</tr>
<tr>
<td align="center"><h3>🇧🇩 Local by default</h3>bKash, SSLCommerz, cash on delivery, ৳ formatting, Bangla fonts, Inside or Outside Dhaka delivery.</td>
<td align="center"><h3>📈 Performance budgets</h3>LCP, INP, CLS and API targets, checked before launch, with slow phones in mind.</td>
<td align="center"><h3>📖 Admin manual handover</h3>A plain-language manual written for the site owner, generated for each site.</td>
</tr>
<tr>
<td align="center"><h3>🎨 Your brand everywhere</h3>One theme file feeds the storefront, admin accent, emails, invoices, icons and social images.</td>
<td align="center"><h3>🌗 Light and dark, on purpose</h3>Both themes designed, not inverted. The admin lets each staff member choose.</td>
<td align="center"><h3>♿ Readable by design</h3>Every colour pair is contrast-checked, and the branding editor blocks unreadable choices.</td>
</tr>
</table>

## Problems Nomsmin solves

| Without Nomsmin | With Nomsmin |
| --- | --- |
| ❌ The agent builds a beautiful homepage and a fake admin page | ✅ A real admin with roles, permissions, 2FA and an audit log |
| ❌ "Admin only" is a hidden button; anyone can call the API | ✅ Every action checks its permission on the server, and the blueprint check flags any that don't |
| ❌ Checkout trusts the price the browser sends | ✅ The server computes every total; tampered prices are ignored |
| ❌ A retried payment webhook charges twice or grants nothing | ✅ Idempotent webhooks plus a reconciliation job |
| ❌ Adding an admin to an existing app creates a second users table | ✅ Scan first, gap report, stop and ask about conflicts |
| ❌ Nobody can see how the pieces connect until it's built | ✅ A visual blueprint you approve before any code |
| ❌ Each new session forgets what was decided | ✅ Project memory in `docs/nomsmin/`, readable by any agent |

## Why Nomsmin is different

| | |
| --- | --- |
| **Phases end green** | Each phase is tested and committed before the next starts. Nothing is "almost done". |
| **One auth, one user table** | In existing projects it builds on what's there and stops to ask about conflicts. |
| **The server decides money** | Prices, discounts, tax and totals come from the database, never from the browser. |
| **Map and code stay in sync** | The blueprint is checked against the code at the end of every phase. |
| **Safety rules beat style** | Ten safety rules that no companion skill or shortcut overrides, unless you explicitly accept the risk. |
| **Updates never break a site** | Each site records its Nomsmin version, and only changes marked safe for existing sites are offered. |

## What's under the hood

```
┌──────────────────────────── skills/nomsmin ────────────────────────────┐
│                                                                        │
│  SKILL.md        setup questions · build order · safety rules          │
│  references/     one file per topic, loaded only in its phase          │
│  scripts/        scan-project · check-companions · blueprint (Node 18) │
│  assets/         templates · example blueprint                         │
│                                                                        │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │ writes and reads
                                    ▼
┌──────────────────────── your-project/docs/nomsmin ─────────────────────┐
│  decisions.md   progress.md   data-model.md   gap-report.md            │
│  blueprint.json → blueprint.html (visual) + blueprint.md (Graphify)    │
│  security-report.md   admin-manual.md                                  │
└────────────────────────────────────────────────────────────────────────┘
```

| Part | What it does |
| --- | --- |
| **Phase references**: architecture, roles and permissions, admin panel, products and orders, payments and events, content, customer side, launch check, add-ons | What to build in each phase and how to prove it works |
| **Checklists**: UI patterns (20), performance (29 plus budgets), security (28), risk flags (10) | Loaded only when a phase needs them |
| **`scan-project.mjs`** | Detects framework, auth, ORM, user tables and admin routes, plus red flags such as committed `.env` files or client-only admin checks |
| **`check-companions.mjs`** | Finds companion skills across 11 agents' folders, and flags overlaps and old copies |
| **`blueprint.mjs`** | `validate` · `render` (HTML + Markdown) · `slice --phase N` · `check --update` |

## What Nomsmin is not

| | |
| --- | --- |
| **Not a boilerplate** | It plans and builds inside your repo, for your site, one phase at a time. |
| **Not a design skill** | Impeccable and Emil Kowalski's skills own the look and feel; Nomsmin tells them where. |
| **Not a hosted service** | Everything runs in your agent and your repo. No account, no telemetry. |
| **Not tied to one agent** | Same skill in Claude Code, Codex, Cursor, Gemini CLI and the rest. |
| **Not legal or tax advice** | It writes starter policies and tax rules, and tells you to have a professional check them. |

## Quickstart

### Just ask your agent

> Install the Nomsmin skill from https://github.com/nomsmin/nomsmin

### Or install it yourself

**One command, every agent on your machine:**

```bash
npx nomsmin
```

**Any agent (skills CLI):**

```bash
npx skills add nomsmin/nomsmin -g
```

**Claude Code plugin:**

```
/plugin marketplace add nomsmin/nomsmin
/plugin install nomsmin@nomsmin
```

**Installer script** (finds every agent on your machine):

```bash
git clone https://github.com/nomsmin/nomsmin && cd nomsmin
node install.mjs              # every detected agent
node install.mjs --dry-run    # see where it would go
node install.mjs --agents=claude-code,cursor
node install.mjs --project    # only this project
```

Restart your agent, then describe your site, or call it directly: `/nomsmin` in Claude Code, `$nomsmin` in Codex, or "use nomsmin" anywhere.

### Recommended companions

| Skill | What it adds | Install |
| --- | --- | --- |
| [Impeccable](https://github.com/pbakaus/impeccable) | Design direction, polish and critique. Owns visual design | `npx impeccable install` |
| [Emil Kowalski skills](https://github.com/emilkowalski/skills) | Motion, interaction feel and UI library picks | `npx skills add emilkowalski/skills` |
| [Graphify](https://github.com/Graphify-Labs/graphify) | Knowledge graph of your codebase and blueprint | `uv tool install graphifyy && graphify install` |

## FAQ

**Q: Do I need to know how to code?**
A: No, but you need to be willing to run commands your agent gives you and to answer its questions. Nomsmin explains every decision in plain words.

**Q: Does it only work with Next.js and Postgres?**
A: Those are the defaults for new sites. For an existing project on another stack, the plan, permission model, blueprint and checklists still apply, and the code adapts to your stack.

**Q: Can I add an admin panel to a site I already have?**
A: Yes. Nomsmin scans it, writes a gap report, fixes urgent security holes first, and builds on your existing auth and user table.

**Q: What does the blueprint cost me?**
A: A few minutes in the planning phase. It pays that back by giving every later phase an exact build list and a check that catches missing permission checks.

**Q: Will updating Nomsmin break my site?**
A: No. Each site records the version it was built with, and only changes marked safe for existing sites are offered, one at a time.

## Development

```bash
node skills/nomsmin/scripts/blueprint.mjs validate skills/nomsmin/assets/blueprint-example.json
node skills/nomsmin/scripts/blueprint.mjs render examples/rupa-silver
node skills/nomsmin/scripts/scan-project.mjs skills/nomsmin/evals/existing-site-gap-report/files/project --md
node skills/nomsmin/scripts/check-companions.mjs --md
cd skills/nomsmin && claude plugin eval . --allow-tools Write,Edit,Bash --scaffold   # test cases (billed runs)
```

See [AGENTS.md](AGENTS.md) for repo rules and [CONTRIBUTING.md](CONTRIBUTING.md) for how to propose changes.

## Roadmap

- ✅ Setup questions, 10-phase build order, safety rules
- ✅ Existing-project mode with gap report
- ✅ Companion-skill detection across 11 agents
- ✅ Visual blueprint with slice and code check
- ✅ Brand and theme system with light/dark and contrast checks
- ✅ Industry packs (SaaS, gym, salon, clinic, school, restaurant, real estate) + write-your-own
- ✅ Demo mode, multi-client platform mode, and rebuild-from-reference with pixel-diff
- ✅ Attack-and-API test suite generated from the blueprint
- 🟡 Demo GIF and recorded example build
- ⚪ Blueprint editing in the browser (drag to add pages and links)
- ⚪ Stack packs beyond Next.js (Laravel, SvelteKit)
- ⚪ Payment provider packs (SSLCommerz, bKash, Stripe) with ready-made tests
- ⚪ Graphify-native blueprint import

Full list in [ROADMAP.md](ROADMAP.md).

## Contributing

Contributions are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) first; the short version is to keep the skill agent-neutral and the scripts dependency-free. Security issues go through [SECURITY.md](SECURITY.md), not public issues.

## Community

- [GitHub Discussions](https://github.com/nomsmin/nomsmin/discussions): questions, ideas, and sites you built with Nomsmin
- [GitHub Issues](https://github.com/nomsmin/nomsmin/issues): bugs and feature requests
- [Security reports](https://github.com/nomsmin/nomsmin/security/advisories/new): private, see [SECURITY.md](SECURITY.md)

## License

MIT © 2026 Noman Sadi. See [LICENSE](LICENSE).
