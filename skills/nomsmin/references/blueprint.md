# Blueprint: the visual map of the whole site

Read in Phase 0 (to draw it), then again at the start and end of every build phase. The blueprint is the site's wiring diagram: every page, what's on it, what each button does, who's allowed to do it, what data it touches, and what happens next. Everyone can read it (owner, designer, developer, agent), and the agent builds from it.

## Files

| File | What it is | Who writes it |
| --- | --- | --- |
| `docs/nomsmin/blueprint.json` | The source of truth: nodes and links | You (the agent) |
| `docs/nomsmin/blueprint.html` | Interactive workspace: a mind map of the site with a progress ring on every branch, a connections view, an interactive **Brand** studio (presets, logos, auto dark palette, WCAG contrast auto-fixer, fonts, fluid type scale and live preview), inline node editing, the **Roadmap** (every step from idea to a looked-after live site), the build plan, a Security tab with the launch-readiness score and a plain-language **Maintenance** console. Opens by double-click | `blueprint.mjs render` |
| `docs/nomsmin/session-brief.md` | Instant `<2 KB` handoff capsule: progress %, active phase, open incidents, recent lessons and next command | `blueprint.mjs brief` |
| `docs/nomsmin/incidents.json` | Plain-language maintenance log of anything broken (who clicked what, when, why it failed, fix commit and lesson) | `blueprint.mjs incident` |
| `docs/nomsmin/lessons.md` | Anti-regression memory written when incidents are resolved, read at the start of future phases | `blueprint.mjs incident resolve` |
| `docs/nomsmin/roadmap.md` | The owner's roadmap: every step to a live site, code and non-code (domain, accounts, content, checks, launch, upkeep), each with who, time, cost and must / recommended / optional / after launch | `blueprint.mjs roadmap` (also written by `init`) |
| `docs/nomsmin/readiness.json` | Launch readiness across six checks beyond security (scale, industry standard, speed, clean code, testing, server and database) | `blueprint.mjs readiness` |
| `docs/nomsmin/perf-results.json` | Lighthouse and load-test results, plus waivers the owner signed off | `blueprint.mjs ingest-perf` |
| `docs/nomsmin/test-results.json` | Feature test results (one happy-path test per page and action) | `blueprint.mjs ingest-results --kind features` |
| `docs/nomsmin/ai-tools.json` | The dashboard AI box's tool list: each action marked `"ai": true`, its permission, what it changes and how it's confirmed (`ai-box.md`) | `blueprint.mjs ai-tools` |
| `docs/nomsmin/blueprint.md` | Readable version: sitemap diagram plus one entry per item. Graphify reads Markdown, so the plan lands in the code graph too | `blueprint.mjs render` |

Never hand-edit the `.html` or `.md` files. Change the JSON and re-render.

## Commands

```bash
node <skill-dir>/scripts/blueprint.mjs init           <project-dir> --name "My Shop" --type store --level intermediate --preset warm-craft # starter blueprint for basic | intermediate | advanced (default from --type); init-lean = --level basic
node <skill-dir>/scripts/blueprint.mjs validate       <project-dir>          # errors + warnings
node <skill-dir>/scripts/blueprint.mjs render         <project-dir>          # writes blueprint.html + blueprint.md
node <skill-dir>/scripts/blueprint.mjs slice          <project-dir> --phase 4  # build brief for one phase
node <skill-dir>/scripts/blueprint.mjs context        <project-dir> --phase 4  # minimal token-budget file list to load
node <skill-dir>/scripts/blueprint.mjs impact         <project-dir> <node-id>  # blast-radius analysis before editing
node <skill-dir>/scripts/blueprint.mjs brief          <project-dir> --out docs/nomsmin/session-brief.md
node <skill-dir>/scripts/blueprint.mjs check          <project-dir> [--update] # comment-aware permission, page, API & thin-page check
node <skill-dir>/scripts/blueprint.mjs drift          <project-dir>            # full map-vs-code, schema & incident drift audit
node <skill-dir>/scripts/blueprint.mjs theme-css      <project-dir> --out src/styles/theme.css
node <skill-dir>/scripts/blueprint.mjs scaffold       <project-dir> [--dry-run] # generate permissions.ts, theme.css, incidents.ts
node <skill-dir>/scripts/blueprint.mjs scaffold-tests <project-dir> --out tests/security/blueprint-attack.spec.ts
node <skill-dir>/scripts/blueprint.mjs scaffold-tests <project-dir> --kind features --out tests/features/blueprint-features.spec.ts
node <skill-dir>/scripts/blueprint.mjs scaffold-tests <project-dir> --kind integration --out tests/integration/blueprint-db.spec.ts # real throwaway Postgres
node <skill-dir>/scripts/blueprint.mjs scaffold-tests <project-dir> --kind ai --out tests/ai-box/blueprint-ai.spec.ts             # AI box rules and refusals
node <skill-dir>/scripts/blueprint.mjs ai-tools       <project-dir>          # docs/nomsmin/ai-tools.json from actions marked "ai": true
node <skill-dir>/scripts/blueprint.mjs ingest-results <project-dir> <report.json> [--kind features] # security-results.json, or test-results.json for feature tests
node <skill-dir>/scripts/blueprint.mjs ingest-perf    <project-dir> <lighthouse.json | load-test.json> [--page home]
node <skill-dir>/scripts/blueprint.mjs readiness      <project-dir> [--md]   # six launch checks beyond security → readiness.json
node <skill-dir>/scripts/blueprint.mjs roadmap        <project-dir>          # the owner's step-by-step roadmap → roadmap.md
node <skill-dir>/scripts/load-test.mjs                <staging-url> --users 25 --duration 30 --out load.json [--i-own-this]
node <skill-dir>/scripts/blueprint.mjs incident       <add|resolve|list> <project-dir> [flags]
node <skill-dir>/scripts/blueprint.mjs gate           <project-dir> [--certified] [--launch] # single release gate (blueprint + drift + tokens + incidents + speed budgets + feature tests + cert; --launch also requires the speed, load and feature results to exist)
node <skill-dir>/scripts/blueprint.mjs tests          <project-dir>            # the attack-test checklist, with ids
node <skill-dir>/scripts/blueprint.mjs certify        <project-dir> [--verify] # security certificate from the test results
node <skill-dir>/scripts/check-tokens.mjs             <project-dir>            # fail on raw hex/rgb/hsl outside theme.css
```

`assets/blueprint-example.json` is a complete example (Atishop, an online store selling everyday goods and digital downloads). Copy its shape.

## Format

```json
{
  "nomsmin_blueprint": 1,
  "site": "Atishop",
  "updated": "2026-11-07",
  "nodes": [
    { "id": "page.product", "type": "page", "label": "Product page", "area": "storefront",
      "route": "/p/[slug]", "parent": "page.shop", "file": "src/app/(site)/p/[slug]/page.tsx",
      "phase": 4, "status": "planned", "about": "One piece of jewellery or one pattern, with photos and the buy box." },
    { "id": "action.order.refund", "type": "action", "label": "Refund order", "area": "admin",
      "file": "src/modules/payments/actions.ts", "phase": 5, "status": "planned",
      "about": "Full or partial refund through the payment provider." }
  ],
  "links": [
    ["page.product", "shows", "section.product.buybox"],
    ["action.order.refund", "requires", "perm.payments:refund"]
  ]
}
```

### Brand (recommended)

A top-level `brand` object powers the interactive **Brand** tab in `blueprint.html` (logos for light/dark/favicon, full light & dark + status colour system, Display/Body/Mono font pickers, granular type scale for Heading, Medium heading, Small heading, Body 1, Body 2, Paragraph and Caption, shape/motion tokens, live preview, and JSON/`theme.css` export). `validate` checks every colour pair for WCAG 2.2 AA contrast, and `theme-css` writes `src/styles/theme.css` directly from it. Shape: see `brand-theme.md` ("In the blueprint").

### Node types (left to right in the graph)

| type | id prefix | Means | Key fields |
| --- | --- | --- | --- |
| `page` | `page.` | A screen with a URL | `route`, `parent` (for the site map tree), `access` |
| `section` | `section.` | A part of a page (buy box, orders table) | — |
| `action` | `action.` | Something a person or system does (button, form, webhook) | `access`, `verify` (system actions), `ai` and `ai_confirm` (AI box tools) |
| `permission` | `perm.` | A permission from the catalogue (`roles-permissions.md`) | `label` = the permission string |
| `table` | `table.` | A database table from `data-model.md` | — |
| `event` | `event.` | A business event (`order.paid`) | — |
| `email` / `job` / `service` | `email.` / `job.` / `service.` | What happens next: an email, a background job, an outside service | — |

Common fields on every node: `id` (unique), `type`, `label` (plain words a site owner understands), `area` (`storefront`, `account`, `admin` or `system`), `phase` (0 to 9), `status` (`planned`, `building`, `built` or `tested`), `about` (one sentence, plain words), `file` (the planned file path, so code lands where the map says).

`access` for pages and actions: `public` (anyone), `user` (signed-in customer), `staff` (needs a `requires` link to a permission), `system` (webhooks and jobs; needs a `verify` field saying how the request is trusted). Defaults come from `area`: storefront is public, account is user, admin is staff, system is system.

### Link types

Links are `[from, type, to]` triples:

| type | from → to | Reads as |
| --- | --- | --- |
| `shows` | page → section | "Checkout shows Payment choice" |
| `links` | page → page | "Home links to Shop" (navigation, drawn in the site map) |
| `calls` | page/section → action | "Buy box calls Add to cart" |
| `requires` | page/action → permission | "Refund order requires payments:refund" |
| `reads` | page/section/action/job → table | "Product page reads product" |
| `writes` | action/job → table | "Place order writes order" |
| `emits` | action/job → event | "Place order emits order.placed" |
| `triggers` | event → email/job/action | "order.paid triggers Order confirmation email" |
| `uses` | action/job/email → service | "Start bKash payment uses bKash" |

## Review the plan before building (if EGM is installed)

If the Elephant-Goldfish Model (EGM) or a "goldfish" review skill is installed, run a fresh-context review of the blueprint before Phase 1: the planning session knows the whole project, so a clean reviewer catches gaps it is blind to (a page with no permission, an event that triggers nothing, a flow with no error path). Feed it `blueprint.md` and fix what it flags, then re-render. Nomsmin's own `blueprint.mjs validate` already catches the structural problems; the goldfish review adds judgment. Without EGM, ask the user to read `blueprint.html` instead.

### Roadmap (optional)

A top-level `roadmap` object holds what only the owner knows: their goal and the steps they've done or chosen to skip. Everything else (built phases, tests, certificate, speed) is ticked from the evidence in `docs/nomsmin/`.

```json
"roadmap": { "goal": "50 class bookings a month", "steps": { "own.domain": "done", "launch.local": "skip" } }
```

Step ids are listed in `roadmap.md`. Re-run `roadmap` (or `render`) after changing them.

## Drawing it in Phase 0

1. Start from the decisions: chosen product types, add-ons, roles, the core admin sections (`admin-panel.md`).
2. List the pages per area with routes and parents (Home, then Shop, then Product…). Admin pages come from the sections this site needs.
3. For each page, add the sections that matter and the actions people take there.
4. Wire every action: `requires` (staff), `writes`/`reads`, `emits`. Every event `triggers` its effects.
5. Assign each node the phase that builds it (`build-phases.md`) and its planned `file`.
6. Run `validate` until there are no errors, then `render` and `roadmap`. Show the user `blueprint.html` (Roadmap tab first: it answers "what do I actually have to do?"). It's the clearest way for a non-developer to approve the plan.

Keep it at the level a person would recognise. A page, a meaningful section, a real action. Skip tiny UI bits (individual buttons that only open a menu). For a typical store this is 80 to 200 nodes.

## Using it in each phase

- **Start of phase:** run `slice --phase N`. It lists exactly what this phase builds and every connection to earlier phases. Build to that list and its file paths.
- **While building:** if reality differs from the plan (a page splits in two, an action needs another permission), update the JSON first, then the code.
- **End of phase:** run `check --update`. It marks nodes whose files now exist as `built`, flags staff actions whose code never checks their permission (ignoring comments), lists pages and API routes (`route.ts`) in the code that aren't on the map, and lists planned files that are missing. Mark nodes `tested` once their tests pass. Then re-render and commit the blueprint with the phase.

## Existing projects

Draw the blueprint of what exists first (`status: "built"`, real file paths), then add what Nomsmin will build (`status: "planned"`). Red nodes in the visual map (staff actions with no permission) are the gap report's security findings, drawn.

## What validate enforces

Errors (fix before rendering for the user):
- Duplicate or missing ids, unknown types, and links to nodes that don't exist.
- Links that don't fit their types (for example `requires` must point at a permission).
- A `staff` page or action with no `requires` (for a page, a `requires` on any parent page also counts).
- A `system` action without `verify`.
- An action marked `"ai": true` that isn't a staff action with a permission, or that touches what the AI box may never touch (roles, passwords and 2FA, refunds and payment settings, deleting or banning people, the audit log, sending to new addresses). Turn the box on with a top-level `"ai_box": { "enabled": true, "monthly_cap": 20 }` (`ai-box.md`).
- A section that no page `shows`.

Warnings (fix or accept):
- An event that triggers nothing.
- A table nothing reads or writes.
- A page that can't be reached through `parent` or `links`.
- A missing `file`, `phase` or `about`.
