# Rebuild-from-reference mode

Read when the user chooses **"rebuild my existing site"** in the start flow, or says "rebuild my site", "redo our old site on a proper system", or "match our current look". The goal: take a site the user owns, recreate its look, layout, CSS and motion closely, put the user's brand on it, and build the full Nomsmin system underneath (admin panel, roles, payments, security).

## Step 1: confirm it's the user's own site

This mode is for a site the **user owns or is authorized to rebuild** (their own site, or a client's with the client's permission). Confirm that in one line before capturing anything, and record it in `decisions.md` ("Rebuild authorized by: owner / client with permission").

If the user instead points at a site they don't own and just likes the look of, don't reproduce that site. Use `design-reference.md` instead: learn general layout and interaction patterns, and build something original in the user's own brand.

What this mode reproduces for the user's own site: layout, spacing, type scale, components, CSS and animation timing, and the user's existing text and images. Fonts carry over when their licence allows the new deployment. Swap in the user's current brand tokens where they want a refresh.

## Step 2: capture the reference

The user provides access to their own site: a URL, or an export or repo. Capture it into `docs/nomsmin/reference/` as plain data to build from.

If the agent can drive a browser (via its built-in browser or a browser automation extension/MCP), capture across the three breakpoints (about 390, 820 and 1280 px), in light and dark if the site has both:
- **Full-page screenshots** per page and breakpoint, the visual source of truth.
- **The computed design system**, pulled with a small script in the page: font families, the type scale actually used, the colour palette (grouped and counted), spacing values, border radii, shadows, and container widths. Save as `reference/design-tokens.json`.
- **Structure** per page: a readable outline of sections and components (hero, nav, card grid, footer), with the real text and image URLs. Save as `reference/<page>.md`.
- **Motion**: for key interactions (menu open, hover, scroll reveal, carousel), note the properties, duration and easing from the computed styles or the animation definitions. Save as `reference/motion.md`.
- **Assets**: download the images and icons the user has rights to into `reference/assets/`. For fonts, record the family and weights; self-host them in the build only if the licence allows, otherwise pick the closest licensed match and note it.

If no browser is available, ask the user for the site's export, HTML, or a repo, plus screenshots, and capture from those.

**Helper tools, if installed** (for the user's own or authorized site only): **REA (Reverse Engineer Anything)** reconstructs structure and logic from a built site, including minified JS bundles, which helps when there's no source. **Scrapling** (a Python adaptive scraper with an MCP server) captures page content and assets across many pages. Both are external tools, not part of Nomsmin's zero-dependency scripts; use them to fill `reference/` faster, then build with the normal flow. They don't change the authorization rule: reconstruct only a site the user owns or is authorized to rebuild.

## Step 3: brand and theme questions

Rebuild exactly, or refresh while keeping the structure? Ask:
1. Keep the current colours, or use a new brand palette? (If new, run the brand questions in `brand-theme.md`.)
2. Keep the fonts, or change them?
3. New logo and favicon?
4. Any sections to drop, add or reorder?
5. Keep the current text, or rewrite any of it?

Write the answers into the theme tokens (`brand-theme.md`). Default is to keep the captured look and only swap the logo.

## Step 4: blueprint from the capture

Turn the captured pages into `blueprint.json`: each page a node with its route and sections, plus the full Nomsmin system the old site probably lacked (admin panel, roles, the product/booking modules for its industry, payments, security). Show the user the blueprint so they see both the familiar front end and the new system behind it.

## Step 5: build to match, then measure

Build the front end from the design tokens and the structure outline, using the design system so it stays consistent and themeable. Then check the match instead of guessing:

- **Side-by-side screenshots** at each breakpoint: the reference and the rebuild. The agent (and the user) compare directly.
- **Pixel-difference score** with the `pixel-diff.mjs` script (below): it overlays the rebuild on the reference screenshot and reports the percentage of pixels that differ, per page and breakpoint. Iterate on the biggest-difference pages until the user is happy. Treat it as guidance, not a pass/fail gate: dynamic content and fonts make 100% identical impossible.
- **Motion check:** compare the key interactions against `motion.md` for duration and easing; Emil Kowalski's skills refine the feel.
- **Accessibility and responsive checks** run as normal (`customer-side.md`), since the original may fail them and the rebuild should not.

## Step 6: the rest of Nomsmin

From here it's the normal phases: auth and roles, admin shell, the industry pack's modules, payments, content (the rebuilt pages become editable components in the composer, so the user can later change them without code), customer side, and the full launch and security check (`attack-tests.md`). The rebuilt pages are content; the system around them is the product.

## The pixel-diff script

`scripts/pixel-diff.mjs` compares two PNGs of the same size and prints the percentage of differing pixels plus a diff image. Node 18+, no dependencies (it reads PNG bytes directly). Usage:

```bash
node <skill-dir>/scripts/pixel-diff.mjs reference.png rebuild.png [--out diff.png] [--threshold 12]
```

Resize both screenshots to the same width before comparing (same viewport). The script is a guide for "how close are we and where", not a gate.
