<p align="center">
  <img src="docs/assets/banner.png" alt="Nomsmin: build the whole system, not just the pretty part. Run npx nomsmin." width="100%">
</p>

<h1 align="center">The whole website. Not just the homepage.</h1>

<p align="center">An agent skill that plans and builds a complete, secure web system, one tested phase at a time.</p>

<p align="center">
  <a href="#quickstart">Quickstart</a> &nbsp;·&nbsp;
  <a href="https://nomsmin.github.io/nomsmin/demo/">Live demo</a> &nbsp;·&nbsp;
  <a href="docs/features.md">What it builds</a> &nbsp;·&nbsp;
  <a href="docs/faq.md">FAQ</a>
</p>

<p align="center">
  <img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-2c56c9">
  <img alt="Version 1.3.2" src="https://img.shields.io/badge/version-1.3.2-2c56c9">
  <img alt="Node 18+" src="https://img.shields.io/badge/node-18%2B-4a6b23">
</p>

<br>

<!-- DEMO GIF: not recorded yet. Record a run from "I want a shop" to the blueprint, save it as docs/assets/demo.gif, and place it here. -->

<br>

## What it is

Coding agents are good at the pretty part. Nomsmin gives them the rest: a Next.js front end, a Postgres database, the back end, and a real admin panel with roles, moderator permissions, 2FA and audit logs.

It plans first, builds one phase at a time, and tests and commits each phase before the next. It works in Claude Code, Codex, Cursor, Gemini CLI and any agent that reads Agent Skills.

<br>

## Quickstart

**1. Install.**

```bash
npx nomsmin
```

Or as a plugin, in the agent you use:

| Agent | Command |
|---|---|
| Claude Code | `/plugin marketplace add nomsmin/nomsmin` then `/plugin install nomsmin@nomsmin` |
| Codex | `codex plugin marketplace add nomsmin/nomsmin` then `/plugins` |
| Copilot CLI | `copilot plugin install nomsmin/nomsmin` |
| Gemini CLI | `gemini extensions install https://github.com/nomsmin/nomsmin` |
| Kimi Code | `/plugins install https://github.com/nomsmin/nomsmin` |
| Pi | `pi install npm:nomsmin` |

Cursor, OpenCode, Hermes, Grok Build and OpenClaw: use `npx nomsmin`.

It then offers the recommended companion skills (design, motion, write-less-code, rebuild). It asks first; say no and nothing else is installed.

**2. Restart your agent.**

**3. Describe your site.** For example: *"I sell handmade jewellery in Dhaka. Me and two helpers will run it."* Or call it directly with `/nomsmin` in Claude Code or `$nomsmin` in Codex.

Every other install option is in [docs/install.md](docs/install.md).

<br>

## See it

Before writing code, Nomsmin draws a blueprint of every page, button, permission and table, and you approve it. It turns green as the site is built.

**[Open the live demo](https://nomsmin.github.io/nomsmin/demo/)**, an example online store called Atishop. Click "How it connects", then "Refund order".

<br>

## What it builds

- **Designed, not generated.** A Framer-level visual standard learned from real Framer templates: commit to one style system (white, black or clean grey with its exact opposite, one vivid accent, one shape), two-tone headlines, accent-only borders, a hover library and mixed scroll reveals, a ban list of AI giveaways (cream pages, outlined rounded boxes everywhere, dusty colours) and a section pattern library, plus a zero-install screenshot loop: the agent captures the site on desktop and phone, in light and dark, and fixes what looks AI-made before a phase is done.
- **Three build levels.** **Basic** (phases 0 to 4) for landing pages and simple sites, **Intermediate** (0 to 6) for stores and booking sites, **Advanced** (0 to 9) for SaaS and web apps. Each level brings matching motion, every level keeps every safety rule, and you can move up a level later without a rewrite.
- **An admin that runs the business.** Products, orders and customers, with super admin, admin and moderator roles, 2FA and an audit log.
- **Only what you sell.** Physical goods, downloads, services, subscriptions, bookings or courses.
- **Payments that can't double-charge.** Server-side totals and verified, idempotent webhooks. Stripe, SSLCommerz, bKash and cash on delivery.
- **Your brand, light and dark.** Interactive **Brand** studio in the blueprint with curated presets, logos, auto dark-mode palette, one-click WCAG contrast auto-fixer, fonts and fluid `clamp()` type scale (Heading, Medium heading, Small heading, Body 1, Body 2, Paragraph), exported straight to `theme.css`.
- **Coding Brain & Maintenance Console.** Zero-dependency blast-radius (`impact`), token-budget `context`, `drift` audit, deterministic scaffolding, proof-backed test ingestion, and a plain-language **Maintenance** console storing every broken click and lesson learned.
- **Your industry.** Packs for SaaS, gyms, salons, clinics, schools, restaurants and real estate.
- **Your existing project.** It scans, writes a gap report, and builds on the auth you already have.

The full tour is in [docs/features.md](docs/features.md).

<br>

## The security report

Before launch, Nomsmin attacks your own staging site with tests generated from the blueprint. It fixes every high and critical problem it finds, then retests.

The result is `security-report.md`. It opens with a plain-language summary and a score out of 100: Green, Amber or Red. Anything only you can do, like replacing a leaked key, is listed as a simple step.

When the tests pass, it issues a 90-day certificate and a README badge. It confirms your own automated checklist passed. It is not an independent audit, and it says so.

<br>

## Contributing

Contributions are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) first: keep the skill agent-neutral and the scripts dependency-free. Report security issues through [SECURITY.md](SECURITY.md), not public issues. Plans are in [ROADMAP.md](ROADMAP.md).

## License

MIT © 2026 Noman Sadi. See [LICENSE](LICENSE).
