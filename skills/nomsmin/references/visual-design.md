# Visual design: the Framer-level standard

Read before designing any screen: Basic Phase 1, Intermediate Phases 1, 3 and 5, Advanced Phases 1, 3, 6 and 7. Impeccable owns visual direction when it's installed (its `DESIGN.md` wins on taste), but the **ban list**, the **section rules** and the **screenshot loop** in this file apply on every site, with or without it.

**The goal:** a site a designer would believe was made by a good studio in Framer or Webflow, not generated. People spot AI sites in a second, and they spot them from *structure* (the same section order every AI produces), not only from colours. So this file controls structure, type and details, then makes the agent look at its own work and fix it.

## The AI template (never ship this shape)

Every AI-built marketing page drifts toward the same page. If the plan looks like this, start again:

1. A full-screen photo with a dark overlay and a huge centred or left headline in heavy capitals, two buttons under it.
2. A row of 3 or 4 stats ("500+ members", "15 coaches").
3. Three identical feature cards, each an icon in a tinted circle, a bold title and two lines of text.
4. Text on the left, image on the right; then the same flipped; then again.
5. Three pricing cards with the middle one raised and labelled "Most popular".
6. A testimonial carousel or three quote cards with five stars.
7. A full-width coloured band: "Ready to start your journey?" and a button.
8. A footer with four link columns.

Each piece is fine alone. All of them, in this order, equal size, with the same reveal, is what reads as AI.

## Ban list (checked on every screen)

Fix any of these before a phase is done:

- **Structure:** the template above; three or more sections in a row with the same layout; every section the same height and padding; every grid the same equal-width cards.
- **Type:** one weight everywhere; display text with default letter spacing; headings in all capitals as the main style (a short capitalised label is fine); condensed "sporty" or "impact" fonts used for long headlines; gradient-filled text; more than two typefaces plus a mono.
- **Colour:** purple-to-blue or indigo gradients; neon glows; a different accent per section; pure `#000` on pure `#fff` for large areas; dark photo overlays that turn the image to mud.
- **Components:** icons inside tinted circles or rounded squares as the main visual; emoji as icons; heavy drop shadows; glassmorphism on everything; "Most popular" ribbons tilted at 45°; five-star rows; badges on every card.
- **Copy:** "Unlock", "Elevate", "Transform your", "Seamless", "Journey", "Next level", "Ready to get started?", "Trusted by thousands"; three-word feature titles with a generic sentence under each; invented stats.
- **Imagery:** generic stock (people high-fiving, laptops on desks, abstract 3D blobs); images that don't match each other in light, colour and crop; AI-generated people.
- **Motion:** every section fading up the same way; things moving before the page can be read; bounce on serious content.
- **Leftovers:** placeholder favicon, "Built with ..." credits for tools, lorem ipsum, links to `#`, "© 2024" when the year is wrong.

## What Framer-level sites do instead

### 1. Type carries the design
- **Big, tight display type.** Hero headlines at 64 to 120px on desktop (the theme's `display` role), weight 500 to 600 rather than 800 to 900, letter spacing -0.03 to -0.05em, line height 0.95 to 1.05. Size and tightness create impact; heavy weight and capitals look cheap.
- **One strong family, used with range.** One sans (or a serif for editorial brands) with clear weight contrast: 600 display, 400 to 500 body, a mono for labels, numbers and small meta. A second family only for a real reason.
- **Small labels do a lot of work.** 12 to 13px eyebrows above sections in mono or small caps with wide tracking, a short number or tag (`01`, `Schedule`, `New`), muted colour.
- **Body text is quiet:** 16 to 18px, line height 1.5 to 1.65, muted colour for secondary text, max width about 60 characters.
- **Balance every headline** (`text-wrap: balance`) and use `text-wrap: pretty` on paragraphs, so lines never end with one orphan word.

### 2. Layout has rhythm, not repetition
- **A real grid:** 12 columns on desktop, 4 on phones, a max width around 1200 to 1280px, outer margins of 20 to 24px on phones and 40 to 64px on desktop. Align everything to it, including images.
- **Vary section shapes.** Pick each section from different patterns in the library below, and never repeat a pattern back to back. Vary density: a dense section is followed by an open one.
- **Asymmetry over centring.** Left-aligned headlines over 7 or 8 columns with supporting text in the remaining 4 or 5. Centre only the rare statement section.
- **Generous, uneven spacing:** sections 96 to 160px apart on desktop (64 to 96px on phones), tighter inside a section. Space separates ideas; borders and boxes are a last resort.
- **Hairlines, not shadows.** 1px borders at low contrast, a subtle inner highlight on cards, and shadows only on things that float (menus, dialogs).

### 3. Section pattern library

Choose the site's sections from these. Each has a different shape, so a page built from them never looks like the template.

| Pattern | Shape | Good for |
| --- | --- | --- |
| **Statement hero** | Huge headline across 10 columns, one line of support text, one primary button and a quiet text link; media below or beside, not behind | Most homepages |
| **Split hero with live element** | Headline left, a real product moment right (a schedule card, a booking widget, an app screen) instead of a stock photo | Apps, booking sites, SaaS |
| **Media-first hero** | Full-bleed image or video with the headline *below* it or in a clean band, never as text over a darkened photo | Visual brands: gyms, restaurants, real estate |
| **Bento grid** | 4 to 6 cards of *different sizes* on the grid, each showing something real (a photo, a number, a mini UI, a quote) | Features, "what you get" |
| **Logo or proof strip** | A slow marquee or a quiet row of partner logos, greyscale, small | Credibility, right after the hero |
| **Sticky scroll story** | Text steps on one side scroll past while a media panel stays pinned and changes per step | How it works, programmes, process |
| **Big number** | One huge figure with a sentence, or 2 to 3 numbers set as typography, not in cards | Proof, results |
| **Editorial list** | Numbered rows with a hairline between them, title left, detail right, a reveal on hover | Services, classes, FAQs, schedules |
| **Horizontal gallery** | A scroll-snapping row of tall images or cards that bleeds off the right edge | Work, rooms, coaches, products |
| **Comparison or pricing table** | Plans as columns in one table with hairlines, the recommended one marked by a subtle background, not a raised card | Pricing |
| **Quote** | One large testimonial set in display type with a small photo and name, or a wall of short quotes in a masonry grid | Social proof |
| **Closing statement** | A short line in display type with one button, on the page background, not a coloured band | End of page |
| **Footer** | A big wordmark or statement, then a compact row of links, contact and legal | Every site |

Rules: no more than one "cards in a grid" section per page; the hero never uses a darkened photo behind the text; pricing is a table or a clean row, never three raised cards with a ribbon.

### 4. Colour with restraint
- Mostly neutrals: an off-white or warm grey background (or a deep near-black for dark brands), 2 or 3 surface steps, text at full and muted strength.
- **One accent, used rarely:** the primary button, one highlighted word, the active state. If everything is accent-coloured, nothing is.
- Section backgrounds change at most once or twice per page (for example one inverted section), and the change means something.
- Photos are graded to match each other and the palette (the same warmth and contrast).

### 5. Details that signal craft
- Buttons: 40 to 48px tall, clear padding, radius matching the theme, a primary and a quiet secondary (text with an arrow, or an outline). Hover shifts the arrow or the background slightly; press scales to 0.97.
- Navigation: a slim bar, logo left, 3 to 5 links, one button right; on scroll it gains a hairline border or a soft blurred background.
- Real content everywhere: real names, prices, times, addresses, photos of the actual place or product. Where content is missing, ask the owner, and meanwhile use clearly marked, realistic placeholders (never lorem ipsum).
- Icons: one set, one stroke width (1.5px), sized with the text, used sparingly and never as the main visual of a section.
- Images: consistent aspect ratios per section, `next/image` with sizes, radius matching cards, and a subtle 1px inner border so light images don't melt into the background.
- Optional texture: a very subtle grain or a soft single-colour gradient behind the hero, never a rainbow mesh.

### 6. Motion with a signature (see `motion.md`)
Pick **one signature moment** per page (for example, the headline revealing word by word with a soft blur, or a sticky scroll story) and keep everything else quieter: sections reveal in slightly different ways (images scale from 1.04 to 1 as they appear, list rows stagger in, numbers count up), and nothing animates the same way three times in a row. On first load, only the hero entrance runs: never wrap the whole page in a second fade.

## The screenshot loop (every phase that builds screens)

Design is checked by looking, not by reading code. Before a phase that builds or changes screens is marked done:

1. **Capture.** Run the dev server, then:
   ```bash
   node <skill-dir>/scripts/screenshot.mjs http://localhost:3000 --out docs/nomsmin/screens
   ```
   It saves full-page screenshots at desktop and phone width, in light and dark, after scrolling through so content that appears on scroll is visible, and lists any console errors. It needs only Node and an installed Chrome, Edge or Chromium. If the agent has its own browser tool, it can use that instead, with the same four views.
2. **Look.** Open every screenshot. Check it against the **ban list**, the **AI template** and the **section rules** above, and answer honestly: *would a designer believe a studio made this?*
3. **Fix and repeat,** at most three rounds. Fix structure first (section patterns, hierarchy), then type, then colour and details.
4. **Show the owner** the final desktop and phone screenshots with a short note of what changed, and record any accepted exceptions in `decisions.md`.

## Done when
- No item from the ban list remains, and the page does not follow the AI template.
- No two neighbouring sections share a pattern, and there is at most one card grid per page.
- The hero headline uses the `display` type role, tight tracking and no forced capitals.
- Light and dark, desktop and phone screenshots all look intentional (no muddy overlays, no cramped phone layout, no horizontal scroll).
- No console errors; a real favicon; no tool credits in the site.
