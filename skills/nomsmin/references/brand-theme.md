# Brand and theme

Read in Phase 1 (create the theme file), Phase 3 (fill it from the brand), Phase 6 (the branding editor), Phase 7 (emails, social images, icons) and Phase 8 (the contrast pass). The goal: the brand lives in **one place**, every surface reads it, both light and dark themes are designed on purpose, and the owner can change colours later without breaking readability.

## One theme file, everything reads it

`src/styles/theme.css` holds every design token as a CSS custom property. Light values go on `:root`, dark values under `[data-theme="dark"]` (and under `prefers-color-scheme: dark` when the mode is "auto"). Tailwind maps to the tokens (in Tailwind v4, an `@theme` block such as `--color-primary: var(--primary)`), so utilities and components never see a raw colour.

**Rule: no hex, rgb or hsl literal outside `theme.css`.** Add a CI grep (or lint rule) for `#[0-9a-fA-F]{3,8}\b` in `src/components` and `src/app`, so a hard-coded colour fails the build.

| Group | Tokens |
| --- | --- |
| Colour | `--bg` `--surface` `--surface-2` `--text` `--text-muted` `--border` `--primary` `--primary-contrast` (text on primary) `--accent` `--accent-contrast` `--focus` |
| Status (fixed, never the brand colour) | `--success` `--warning` `--danger` `--info` |
| Type families | `--font-display` `--font-body` `--font-mono` |
| Type scale (with `.type-*` helpers) | `display` (Display, for hero headlines), `h1` (Heading), `h2` (Medium heading), `h3` (Small heading), `body1` (Body 1), `body2` (Body 2), `paragraph` (Paragraph), `caption` (Caption / Label), each with font, size, weight, line-height and letter-spacing tokens. Sizes grow smoothly from the mobile size at a 360px screen to the desktop size at 1440px. Display and headings are set big and tight (`visual-design.md`): weight 500 to 600 with negative letter spacing, not heavy capitals |
| Shape | `--radius-sm` `--radius-md` `--radius-lg` `--radius-full`, `--shadow-1` … `--shadow-3`, `--border-width` |
| Space | `--space-1` … `--space-12` on a 4px base |
| Motion | `--duration-instant` `--duration-fast` `--duration-normal` `--duration-slow` `--duration-sheet`, `--duration-enter`, `--ease-out` `--ease-in-out` `--ease-drawer`, `--enter-distance` `--enter-blur` `--stagger` `--press-scale` (Emil Kowalski's skills pick the values when installed; otherwise `motion.md`, including reduced motion). The Brand tab's **Motion level** (Basic, Intermediate, Advanced) is saved as `motion.level` and decides how much moves |

Generate `src/styles/theme.css` directly from the blueprint's `brand` object instead of hand-writing tokens:

```bash
node <skill-dir>/scripts/blueprint.mjs theme-css <project-dir> --out src/styles/theme.css
```

## Where the values come from

1. **The user's brand kit**, recorded in `decisions.md` (logo, colours, fonts).
2. **Impeccable's `DESIGN.md`**, written when Impeccable sets the design direction in Phase 3.
3. **Nomsmin's neutral defaults** until then: a calm neutral base with one accent, so Phases 1 and 2 never block on design.

The owner's later edits in the admin (Phase 6) are stored as the `brand` setting and override the file's defaults at runtime. The root layout reads the brand setting on the server (cached, revalidated by tag on save) and renders a small `<style>` that sets only the brand-derived tokens. Derive the rest instead of asking the owner for them: `--primary-contrast` is white or near-black, whichever gives the higher contrast; hover and active shades come from `color-mix()` or OKLCH lightness steps.

## Light and dark

The setup question gives four modes: **auto** (follow the device; the default), **light only**, **dark only**, or **auto plus a toggle**.

- Use `next-themes` (no flash of the wrong theme) to set `data-theme` and `color-scheme` on `<html>`. Match its settings to the chosen mode, because a mismatch makes the site ignore the visitor's device: **auto** and **auto plus a toggle** use `defaultTheme="system"` with `enableSystem`; **light only** or **dark only** use `forcedTheme`. Record the mode once in `decisions.md`, in one plain sentence.
- Check images over both themes: a light-theme fade laid over a dark photo turns it grey. Text over photos sits on a dark fade in both themes, or better, beside the photo (`visual-design.md`).
- Design both themes on purpose; don't just invert. Light is a white page (or a clean neutral grey with white cards); dark is black or within a hair of it (`#000000` to `#0b0b0c`), with surfaces stepping up in neutral greys (`#141414`, `#1c1c1c`), never charcoal, slate or brown-grey. The accent often needs a brighter step in dark. Neutral borders stay faint in both (see `visual-design.md`, Colour and borders).
- **Clean, vivid colour only.** Backgrounds are white, black or neutral grey, never cream, beige or sand; the accent is saturated (lime, signal orange, red-orange, yellow, electric blue), never dusty or brownish. A warm page is an owner's explicit choice, recorded in `decisions.md`.
- The logo needs a dark-background variant. Check transparent product photos on both backgrounds.
- **Emails stay light** (dark-mode email clients rewrite colours unpredictably), using brand colours that pass contrast on white.

## The admin panel's theme

The admin is a work tool: readability beats branding.
- Neutral base with the brand's primary colour **only as the accent** (primary buttons, focus ring, active nav item, logo in the sidebar).
- Each staff member picks light, dark or auto, stored per user.
- Status colours (paid, pending, failed, low stock) are the fixed semantic tokens and never brand-coloured, so a red brand can't make "paid" look like an error.
- The storefront and customer account are fully branded.

## Contrast rules (enforced, both themes)

WCAG 2.2 AA: **4.5:1** for body text, **3:1** for large text (24px and up, or 18.66px bold) and for UI parts such as borders of inputs, focus rings and icons that carry meaning.

Check every pair, in light and in dark: `--text` on `--bg` and `--surface`; `--text-muted` on `--bg` and `--surface`; `--primary-contrast` on `--primary`; `--primary` on `--bg` (links, outlined buttons); `--focus` on `--bg`; status colours on `--bg`.

```ts
// lib/brand.ts: the same check runs in the branding editor and in CI
const lum = (hex: string) => {
  const [r, g, b] = hex.replace("#", "").match(/../g)!.map((h) => parseInt(h, 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export const contrast = (a: string, b: string) => {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
```

## The branding editor (Phase 6)

- Lives in **Settings → Branding**, permission `settings:edit`, audit-logged with before and after values.
- Edits logo (light and dark), favicon, primary and accent colours, display and body fonts, mode, and social links.
- **Live preview** of the real pieces in both themes: header, primary button, product card, price, form field with focus, and the email header.
- **On save, the server re-checks contrast.** If a pair fails, block the save with a plain message ("White text on this green is hard to read (3.1:1, needs 4.5:1)") and offer the nearest passing shade, found by stepping OKLCH lightness until it passes. Never auto-change a brand colour silently.
- Uploads: SVG logos are sanitised and size-limited. Raster logos get resized versions; favicons are generated from the logo.
- Saving revalidates the brand cache tag, so the whole site updates at once.

## Fonts

- Self-hosted with `next/font`: two families at most, two or three weights each.
- The owner picks from a short vetted list (licence-safe, fast, with the scripts the site needs), never an arbitrary upload.
- **Bangla and other scripts:** the stack must include a face for that script (Hind Siliguri, Noto Sans Bengali, Anek Bangla). Bengali body text needs a line height of 1.6 or more. Test long Bangla strings in buttons and tables.

## Brand assets checklist

Every one of these reads the brand setting or tokens, and none is hard-coded:

- [ ] Logo, light and dark (SVG preferred)
- [ ] Favicon set: SVG, 32px PNG, 180px Apple touch icon, and 192/512px manifest icons (needed for PWA)
- [ ] Social share image template (`next/og`): logo, product photo, name and price
- [ ] Email header and footer layout
- [ ] Invoice PDF header
- [ ] Maintenance page and 404 page
- [ ] Admin sidebar logo and login screen

## In the blueprint (and the Brand tab)

Record the brand in `blueprint.json` so the **Brand** tab in `blueprint.html` lets the owner upload logos (light, dark, favicon), pick every light/dark and status colour with live WCAG 2.2 AA contrast checks, choose fonts, tune the full type scale (`h1` Heading, `h2` Medium heading, `h3` Small heading, `body1` Body 1, `body2` Body 2, `paragraph` Paragraph, `caption` Caption), preview storefront + admin UI in both themes, and export updated `blueprint.json` or `theme.css`. `blueprint.mjs validate` checks every colour pair, and `blueprint.mjs theme-css` generates `src/styles/theme.css` directly from it:

```json
"brand": {
  "name": "Atishop",
  "tagline": "Everyday essentials and digital downloads.",
  "mode": "auto",
  "adminTheme": "neutral-accent",
  "logo": { "light": "/brand/logo-light.svg", "dark": "/brand/logo-dark.svg", "favicon": "/brand/favicon.svg", "alt": "Atishop" },
  "fonts": { "display": "Bricolage Grotesque", "body": "Hind Siliguri", "mono": "DM Mono" },
  "typography": {
    "display":   { "label": "Display (hero)",  "font": "display", "minSize": "2.75rem", "size": "5.5rem", "weight": 600, "lineHeight": 1.0, "letterSpacing": "-0.04em" },
    "h1":        { "label": "Heading",         "font": "display", "minSize": "2rem", "size": "3.5rem",    "weight": 600, "lineHeight": 1.08, "letterSpacing": "-0.03em" },
    "h2":        { "label": "Medium heading",  "font": "display", "size": "1.75rem",   "weight": 600, "lineHeight": 1.22, "letterSpacing": "-0.015em" },
    "h3":        { "label": "Small heading",   "font": "display", "size": "1.25rem",   "weight": 600, "lineHeight": 1.3,  "letterSpacing": "-0.01em" },
    "body1":     { "label": "Body 1",          "font": "body",    "size": "1.125rem",  "weight": 400, "lineHeight": 1.6,  "letterSpacing": "0em" },
    "body2":     { "label": "Body 2",          "font": "body",    "size": "0.9375rem", "weight": 400, "lineHeight": 1.55, "letterSpacing": "0em" },
    "paragraph": { "label": "Paragraph",       "font": "body",    "size": "1rem",      "weight": 400, "lineHeight": 1.65, "letterSpacing": "0em" },
    "caption":   { "label": "Caption / Label", "font": "body",    "size": "0.8125rem", "weight": 500, "lineHeight": 1.4,  "letterSpacing": "0.01em" }
  },
  "colors": { "background": "#ffffff", "surface": "#f5f5f5", "surface2": "#ebebeb", "text": "#0e0e0e", "muted": "#5e5e5e", "border": "#e6e6e6", "primary": "#e8460f", "accent": "#0e0e0e", "focus": "#e8460f" },
  "dark":   { "background": "#0a0a0a", "surface": "#141414", "surface2": "#1c1c1c", "text": "#f4f4f0", "muted": "#a3a3a3", "border": "#262626", "primary": "#ff6a2b", "accent": "#f4f4f0", "focus": "#ff6a2b" },
  "status": { "success": "#1f884d", "warning": "#b7791f", "danger": "#c53030", "info": "#2563eb" },
  "shape":  { "radiusSm": "12px", "radiusMd": "999px", "radiusLg": "28px", "borderWidth": "1px", "spaceBase": "4px" },
  "motion": { "preset": "crisp", "level": "intermediate" }
}
```

## Phase checklist

| Phase | Brand and theme work |
| --- | --- |
| 1 | `theme.css` with neutral defaults for light and dark, `next-themes`, font loading, the no-hard-coded-colours CI check |
| 3 | Fill tokens from the brand kit or Impeccable's `DESIGN.md`. Admin theme: neutral plus accent, per-staff light/dark toggle. Impeccable critique in both themes |
| 6 | Branding editor with live preview and the contrast gate. Logo and favicon uploads |
| 7 | Emails, social images, favicon set, manifest and invoice header from the brand setting |
| 8 | Contrast pass for every pair in both themes. Screenshot key pages in light and dark for the owner |
