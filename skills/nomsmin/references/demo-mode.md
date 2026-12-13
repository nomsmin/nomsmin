# Demo mode: a convincing system in hours, not weeks

Read when the user wants a **demo** to show a client or test an idea, not a site going live with real customers. It's chosen in the start flow, or whenever the user says "demo", "prototype", "mockup to show the client" or "pitch".

A demo looks and clicks like the finished system: storefront, member area and admin panel, with realistic data. It cuts the slow parts (real payments, real auth hardening, migrations discipline). It must still be honest that it's a demo, and it must be built so it can **grow into the real system without a rewrite**.

## What changes vs a real build

| Area | Real build | Demo mode |
| --- | --- | --- |
| Phases | 0 to 9, each tested and committed | 0 (plan and blueprint), then one fast **demo build**, then stop |
| Data | Real database, migrations | Same schema and module interfaces, filled by a **seed script** from the pack's demo recipe |
| Login | Real auth, 2FA for staff | **Role switcher**: "View as owner / manager / staff / customer" buttons, no passwords |
| Payments | Gateways, webhooks | Fake checkout that always succeeds and marks the order paid, labelled as demo |
| Messages | Email, WhatsApp, SMS | Shown in an in-app "outbox" panel instead of being sent |
| Security | Full checklist | Demo deploy is **password-protected and `noindex`**, and holds no real personal data |
| Design | Full brand pass | Brand colours, logo and fonts applied (they sell the demo); Impeccable polish on the 5 screens the client will see first |

## Rules that still hold in demo mode
- **No real personal data**, ever. Synthetic names, phones and addresses only.
- **Never connect real payment keys** or send real messages.
- **Behind a password** (host-level password protection or basic auth) with `X-Robots-Tag: noindex`.
- A visible **"Demo" ribbon** and a **Reset demo** button (re-runs the seed), so a client can click freely.
- Keep the real architecture: same folders, modules, schema and permission catalogue (`architecture.md`). Only the data source, auth and payments are swapped behind their interfaces. That's what makes the upgrade cheap.

## Demo build steps
1. **Phase 0 as normal**, but short: setup questions, pack, `decisions.md` (`mode: demo`), data model, **blueprint** (`blueprint.html` is itself a strong pitch).
2. **Seed script** (`scripts/seed-demo.ts`) from the pack's demo data recipe: realistic volumes, local names, amounts in the site's currency, local phone formats, dates spread over recent weeks, with peaks that look like a real business. It must be deterministic (a fixed random seed) so every reset looks the same.
3. **Role switcher** in a demo-only layout, gated by `DEMO_MODE=true`. The real auth module stays in place, ready for Phase 2.
4. **Build the screens in blueprint order:** the customer journey first (home → product or plan → checkout or booking → account), then the admin journey (dashboard → list → detail → action). Use real components from the design system, not throwaway markup.
5. **Make the 10 most-shown actions work end to end** against seeded data (book a class, check in a member, refund an order…). Everything else can be view-only, marked "Coming in the full build".
6. **Polish what the client will see first:** run Impeccable's critique on the home page, the dashboard and one detail page. Then use Emil's skills for the two or three moments that should feel delightful.
7. **Record a walkthrough** if the user wants one: the `ui-demo` skill (ECC) records a polished video with Playwright.
8. **Deploy** behind a password. Give the user the link, the demo logins (role switcher) and the reset button.

## Upgrading a demo to the real thing
When the client signs, set `mode: real` in `decisions.md`, keep the code, and run the normal phases. Phase 1 adds env validation, migrations from the demo schema, staging and monitoring. Phase 2 replaces the role switcher with real auth and 2FA. Phase 5 replaces the fake checkout with gateways. Blueprint items built in the demo are marked `building`, not `built`, until each phase's tests pass. The demo was never tested to production standards, so nothing from it counts as done until it is.
