# Design reference (inspiration without copying)

Read when the user points to a site they **do not own** and says "make it feel like this", "I like this layout", or "use this as inspiration". Unlike rebuild mode (`site-rebuild.md`, which is only for sites the user owns or has permission to rebuild), design-reference mode learns **general craft patterns** and builds an original design in the user's own brand.

## What to take vs never copy

| Take (general patterns) | Never copy |
| --- | --- |
| Layout rhythm, grid density, and whitespace balance | Logos, brand names, taglines, or copy |
| Navigation structure (sticky header, mega menu, sidebar pattern) | Illustrations, product photos, or custom icons |
| Interaction feel (card density, drawer transitions, table ergonomics) | Identical colour palettes + font pairings lifted verbatim |
| Section ordering and conversion flow (hero → proof → offer → FAQ) | Proprietary assets, CSS files, or source markup |

## How to run it in Phase 0 and Phase 3

1. **Ask what they like about it.** One short question: is it the spacing and calmness, the bold typography, the product grid, the checkout flow, or the navigation?
2. **Write a short pattern brief** in `docs/nomsmin/decisions.md` (3 to 5 bullets in plain words, e.g. "Generous whitespace, 4-column card grid on desktop, sticky filter bar, crisp 1px borders instead of heavy shadows").
3. **Apply the user's own brand.** Set their logo, colours, and full typography scale (Heading, Medium heading, Small heading, Body 1, Body 2, Paragraph) in `blueprint.json`'s `brand` object and review it in the **Brand** tab of `blueprint.html` (`brand-theme.md`).
4. **Hand the pattern brief to Impeccable** (if installed) in Phase 3 to generate an original `DESIGN.md`, and use Emil Kowalski's skills (or `ui-patterns.md` Motion defaults) for interaction feel.
5. **Contrast and accessibility still win.** Even if the reference site uses low-contrast grey text or tiny tap targets, your build follows WCAG 2.2 AA contrast and 44×44 px touch targets (`brand-theme.md`, `ui-patterns.md`).
