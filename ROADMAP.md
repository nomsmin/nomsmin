# Roadmap

✅ done · 🟡 in progress · ⚪ planned

## Core
- ✅ Setup questions with defaults and "assumed" tracking
- ✅ 10-phase build order with a definition of done per phase
- ✅ Ten safety rules and guidance precedence
- ✅ Project memory in `docs/nomsmin/` (decisions, progress, data model)
- ✅ Versioned updates (`nomsmin_version` plus changelog entries marked *applies to existing sites*)

## Blueprint
- ✅ `blueprint.json` format: pages, sections, actions, permissions, tables, events, follow-ups
- ✅ Interactive `blueprint.html`: site map, connections graph, build plan
- ✅ `blueprint.md` for Graphify and readers
- ✅ `slice --phase N` build briefs and `check --update` against the code
- ⚪ Edit the blueprint in the browser (add pages and links by drag and drop, export JSON)
- ⚪ Graphify-native import so blueprint nodes merge with code nodes
- ⚪ Diff view between two blueprint versions

## Brand and theme
- ✅ One theme file for light and dark, with a no-raw-colours CI check
- ✅ Branding editor spec with live preview and a contrast gate
- ✅ Brand palette and contrast check in the blueprint
- ✅ Generate `theme.css` straight from the blueprint's brand object (plus interactive Brand tab in `blueprint.html`)

## Existing projects
- ✅ `scan-project.mjs`: stack, user tables, conflicts, red flags
- ✅ Gap report template and "urgent fixes first"
- ⚪ Draw a starter blueprint automatically from the scanned routes and server actions

## Companions and agents
- ✅ Companion detection across 11 agents (Impeccable, Emil Kowalski's skills, Graphify)
- ✅ Cross-agent installer and Claude Code plugin manifest
- ⚪ Install paths for more agents as they adopt Agent Skills

## Packs
- ⚪ Payment packs with ready-made tests: SSLCommerz, bKash, Stripe, Nagad
- ⚪ Stack packs: Laravel, SvelteKit, Remix
- ⚪ Courier integrations for Bangladesh (Steadfast, Pathao, RedX)

## Proof
- 🟡 Demo GIF and README screenshots
- ⚪ A full example site built end-to-end with Nomsmin, phase by phase, in its own repo
- ⚪ Larger eval set (bookings, courses, subscriptions, existing Laravel app)
