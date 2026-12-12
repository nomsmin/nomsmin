# Domain packs: any industry, same rigour

Read in Phase 0 when the site belongs to a specific industry (gym, salon, clinic, school, restaurant, real estate…). Nomsmin's core (auth, roles, products, orders, payments, content, admin) is industry-neutral. A **domain pack** adds what that industry needs on top: extra tables, features, roles, dashboard tiles, risks, demo data and a blueprint starter, so the agent doesn't improvise the parts clients care about most.

## Ready-made packs

| Pack | File | Built on core modules |
| --- | --- | --- |
| Gym, fitness studio, martial arts | `packs/gym.md` | subscription, booking, service, physical, course |
| Salon, spa, barber, beauty clinic | `packs/salon-spa.md` | booking, service, physical, subscription |
| Clinic, dental, diagnostic centre | `packs/clinic.md` | booking, service |
| Coaching centre, school, tutoring, academy | `packs/coaching-school.md` | course, subscription, booking |
| Restaurant, cafe, cloud kitchen | `packs/restaurant.md` | physical (menu items), booking (tables) |
| Real estate listings, agency, rentals | `packs/real-estate.md` | listings (content), booking (viewings), subscription (agent plans) |
| SaaS product (solo, team, usage-based, API) | `packs/saas.md` | subscription, multi-tenant, roles, API keys |
| Agency, corporate, portfolio, or lead-gen site | core + `content.md` (no commerce) | content (page composer, case studies, blog), contact/quote intake forms, lead inbox in admin |

Read only the pack you need.

## When no pack fits: write one

The universal part. Any industry can be turned into a pack in Phase 0, before the data model:

1. **Interview briefly** (inside the setup questions): what do customers buy or book, what does staff do every day, what goes wrong today, what do they report on?
2. **Map onto core modules first.** Most businesses are some mix of subscription, booking, service, physical goods, digital goods and courses. Only invent a new module for something none of these cover.
3. **Write `docs/nomsmin/pack.md` in the project** using the template below. It's that site's pack, and every later phase reads it alongside the core references.
4. **Check it against the safety rules**, especially permission scoping (who can see whose data) and money timing (when is the customer charged).
5. If the pack is good and reusable, suggest the user contribute it to Nomsmin's `references/packs/`.

## Pack template

Every pack, ready-made or new, uses these sections:

```markdown
# <Industry> pack
## Variants              (kinds of business this covers, and what changes between them)
## Core modules used     (which Nomsmin modules, and how each maps to this industry)
## Extra tables          (beyond the core data model; one line each)
## Features              (must-have first, then nice-to-have; plain words)
## Roles and permissions (extra roles and catalogue entries; scoping rules)
## Admin sections and dashboard tiles
## Customer side         (what customers see and do)
## Integrations          (hardware, messaging, local services)
## Industry risks        (what goes wrong in this industry, and the guard for each)
## Demo data recipe      (what to seed so a demo feels real)
## Blueprint starter     (the key pages and actions to draw first)
```

## How a pack plugs into the phases

- **Phase 0:** setup question 2 also asks the industry. Load the pack, add its tables to `data-model.md`, its roles to the permission catalogue, and its starter pages to `blueprint.json`. Record `pack: <name>` in `decisions.md`.
- **Phases 2–7:** each pack feature is assigned to the phase that matches it. For example, staff roles go in Phase 2, the front-desk screen in Phase 3, and memberships in Phase 4–5. The blueprint's `phase` field carries this, so `slice --phase N` includes pack items automatically.
- **Phase 9:** the pack's nice-to-have features are add-ons.
- **Demo mode** (`demo-mode.md`) uses the pack's demo data recipe.
- **Multi-client platforms** (`multi-tenant.md`) use the pack per tenant. One gym platform serves many gyms.
