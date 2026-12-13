# Visual design: the Framer-level standard

Read before designing any screen: Basic Phase 1, Intermediate Phases 1, 3 and 5, Advanced Phases 1, 3, 6 and 7. Impeccable owns visual direction when it's installed (its `DESIGN.md` wins on taste), but the **style system**, the **ban list**, the **section rules** and the **screenshot loop** in this file apply on every site, with or without it.

**The goal:** a site a designer would believe was made by a good studio in Framer or Webflow, not generated. People spot AI sites in a second: a cream page, a thin outline and the same rounded corner on every box, dusty colours, one fade-up on every section, and the same section order every AI produces. Good sites do the opposite: they **commit to one clear style** and carry it through every section, button, hover and scroll.

This file is based on studying real, current Framer templates (gyms, studios, portfolios, agencies). What they share is below.

## 1. Commit to one style system first

The style system comes from the direction the user chose (`design-invention.md`): the user's own choices and brand first, then the concept, then the picked styles. This section is how to write it down and hold every screen to it.

Before any screen, write the site's style system in `docs/nomsmin/decisions.md` (and the blueprint's `brand`). Six decisions, each made on purpose:

| Decision | Choose one | Notes |
| --- | --- | --- |
| **Base** | White `#ffffff`, black `#000000` to `#0b0b0c`, or a clean light grey (`#eeeeec` to `#f4f6f8`) | The page colour. Never cream, beige, sand or a brown-tinted grey |
| **Opposite** | The exact opposite of the base: near-black `#0a0a0a` to `#111` on a light base, near-white `#f4f4f0` to `#fff` on a dark one | Used for text and for full-width inverted sections |
| **Accent** | One vivid, saturated colour: lime `#c6f432`, signal orange `#ff5a1f`, red-orange `#ff4a33`, yellow `#ffd43b`, electric blue `#2140e8` | Never dusty, faded or brownish. See where it goes below |
| **Shape** | Sharp (0 to 4px), rounded (10 to 16px) or soft (24 to 32px cards, pill buttons) | One choice for the whole site. Buttons, cards, images and inputs all follow it |
| **Display type** | A condensed face in capitals (Anton, Oswald, Roboto Condensed, Clash Display) **or** a clean grotesk in sentence case (Inter Display, Switzer, Satoshi, Geist, Bricolage) | Plus one body sans and an optional mono for labels and numbers |
| **Signature** | One or two signature elements from section 6 | The thing people remember |

The directions that come up again and again:

| Direction | Base and opposite | Accent | Shape and type | Good for |
| --- | --- | --- | --- | --- |
| **Dark performance** | Black page, near-white text, sections step up to `#141414` | Neon lime or signal orange | Sharp or rounded, condensed caps headlines, mono labels | Gyms, sport, coaching, gaming |
| **Light contrast** | White page with full-width near-black sections in between | Lime, orange or yellow | Sharp, condensed caps or bold grotesk, a visible grid | Coaching, agencies, events |
| **Soft premium** | White or light grey page, white and black cards on it | Orange, red-orange or yellow | Soft: 24 to 32px cards, pill buttons, grotesk at weight 400 to 500 with very tight tracking | Studios, wellness, clubs, SaaS |
| **Monochrome** | Pure black and white only | None, or white glow | Very round or very sharp, black-and-white photography | Portfolios, fashion, product |
| **Bold studio** | Light grey or white page, black footer | Several saturated colours in the content itself (cards, photos), the UI stays neutral | Soft, playful, interactive | Agencies, creative brands |

A cream or warm page is allowed only when the brand is literally paper or craft (a stationer, a bakery) **and** the owner chose it after seeing a white or black version. Record that in `decisions.md`.

## 2. The AI template (never ship this shape)

Every AI-built marketing page drifts toward the same page. If the plan looks like this, start again:

1. A full-screen photo with a dark overlay and a huge centred headline, two buttons under it.
2. A row of 3 or 4 stats in identical outlined boxes.
3. Three identical feature cards, each an icon in a tinted circle, a bold title and two lines of text.
4. Text on the left, image on the right; then the same flipped; then again.
5. Three pricing cards with the middle one raised and labelled "Most popular".
6. A testimonial carousel or three quote cards with five stars.
7. A full-width coloured band: "Ready to start your journey?" and a button.
8. A footer with four link columns.

Each piece is fine alone. All of them, in this order, equal size, on a beige page, in outlined rounded boxes, with the same reveal, is what reads as AI.

## 3. Ban list (checked on every screen)

Fix any of these before a phase is done:

- **Colour:** cream, beige, sand, parchment or brown-tinted grey page backgrounds; a dark mode in charcoal, brown-grey or slate instead of black; muddy, washed-out colours (dusty brick, olive, khaki, mustard, faded teal) that make a site look old and dirty; purple-to-blue gradients; a different accent per section; dark photo overlays that turn the image to mud.
- **Boxes:** every block wrapped in its own outlined, rounded box (a thin grey border plus the same 8 to 16px corner on every card, image, table and panel); cards inside cards; a border around a section that already has space around it; grey borders that are clearly visible on every element.
- **Half-committed style:** rounded cards next to sharp buttons; capitals in one heading and sentence case in the next; two display fonts; an accent that appears once and then never again.
- **Type:** one weight and size step everywhere; display text with default letter spacing; long paragraphs in capitals; gradient-filled text; more than two typefaces plus a mono.
- **Components:** icons inside tinted circles as the main visual; emoji as icons; heavy grey drop shadows; glassmorphism on everything; ribbons tilted at 45°; badges on every card.
- **Copy:** "Unlock", "Elevate", "Transform your", "Seamless", "Journey", "Next level", "Ready to get started?", "Trusted by thousands"; three-word feature titles with a generic sentence under each; invented stats.
- **Imagery:** generic stock (high-fives, laptops on desks, 3D blobs); photos that don't match each other in light, colour and crop; AI-generated people.
- **Motion:** every section fading up the same way; buttons and links with no hover at all, or all with the same small colour change; things moving before the page can be read.
- **Leftovers:** placeholder favicon, "Built with ..." credits for tools, lorem ipsum, links to `#`, the wrong year in the footer.

## 4. Colour and borders

- **Two neutrals that are exact opposites, plus one accent.** The page is the base; text and inverted sections are the opposite. Surfaces step up in neutral greys with no brown, yellow or blue in them (light: `#ffffff` cards on a `#eeeeec` page, or `#f5f5f5` panels on a white page; dark: `#141414` and `#1c1c1c` on black). Muted text is a clean mid grey, or the opposite colour at 60 to 70% opacity.
- **Alternate base and opposite.** Most of these sites switch between the base and a full-width section in the opposite colour two or three times per page (white, black, white), so the page has rhythm without boxes.
- **Where the accent goes,** and only here: the primary button; the second line or last words of a headline; the active and hovered nav link; small labels and their dot or square marker; step numbers and big stats; the recommended plan; one highlighted card or quote block. Nowhere else.
- **Borders:** neutral borders are almost invisible: black at 6 to 8% on light, white at 6 to 10% on dark, used for table rows, list dividers and inputs. The **only strong border is in the accent colour**, on the thing that is selected or recommended (the recommended plan, the active tab, a featured quote, a focused field). Never a visible grey outline around every card.
- **Photography is graded as one set:** many of these sites use black-and-white or heavily graded photos, so the accent is the only colour on the page. Clean whites, deep blacks, no brown or grey haze.
- **Dark sections** can carry a soft glow of the accent behind a hero or call to action (a large blurred radial gradient at low opacity). One per page.

## 5. Type carries the design

- **Big, tight display type.** Hero headlines at 72 to 96px on desktop (the theme's `display` role), line height 0.9 to 1.0, letter spacing tight: about -0.02em for condensed capitals, -0.04 to -0.05em for grotesks in sentence case.
- **Two styles that both work, if you commit:**
  - *Condensed capitals* (sport, performance): Anton, Oswald, Roboto Condensed or Clash Display at weight 600 to 700, capitals for headings, short lines, a plain sans for body.
  - *Grotesk in sentence case* (premium, studio, SaaS): Inter Display, Switzer, Satoshi or Geist at weight **400 to 500**, very tight tracking, never bold.
- **Two-tone headlines.** Nearly every one of these sites splits the headline: the first part in full colour, the second in muted grey or in the accent. "Train by heart, *not by guesswork.*" "Strength is built. *Not given.*" Use it on the hero and section titles (not every heading).
- **Optional contrast face:** one line in an italic serif inside a sans headline (for example Instrument Serif) for a softer brand. One per page.
- **Small labels do a lot of work.** 11 to 13px eyebrows above sections in mono or small capitals with wide tracking and a small accent marker (`■ PLAN YOUR WEEK`, `● Design services`, `01 / Services`).
- **Numbers as type.** Prices, stats, times and steps set big in the display face or mono, with a small unit after them (`$89 / mo`, `140 bpm`, `71 → 58`).
- **Body text is quiet:** 15 to 18px, line height 1.5 to 1.65, muted colour, max about 60 characters per line. Balance headlines (`text-wrap: balance`) and use `text-wrap: pretty` on paragraphs.

## 6. Signature elements (pick one or two)

These are what made each studied site memorable. Pick one or two that suit the brand; don't use them all.

- **Giant wordmark footer:** the brand name set edge to edge across the bottom of the page, in the display face (or in the accent).
- **Marquee band:** a slow, endless strip of keywords separated by a glyph (`✦`, `•`, `/`), sometimes two strips crossing at a slight angle like tape.
- **Ghost type:** a huge word in outline or at 5% opacity behind a section ("MEASURE", "PROGRESS").
- **Visible grid:** thin layout lines with small corner marks where they cross, sections sitting in the cells.
- **Live UI instead of icons:** a real widget in the hero or a card: a timetable strip, a heart-rate slider, a progress chart, a booking card, chips floating over a photo.
- **Before and after numbers:** `71 → 58 bpm` as the proof, instead of five stars.
- **Sticky stack:** cards or steps that pin and stack as you scroll.
- **A playful interaction:** something to drag, flick or pull (a card pile, a ribbon).

## 7. Layout has rhythm, not repetition

- **A real grid:** 12 columns on desktop, 4 on phones, a max width around 1200 to 1280px, outer margins of 20 to 24px on phones and 40 to 64px on desktop. Align everything to it, including images.
- **Vary section shapes.** Pick each section from different patterns in the library below, and never repeat a pattern back to back. Vary density: a dense section is followed by an open one.
- **Asymmetry over centring.** Left-aligned headline over 7 or 8 columns with the supporting text and a button in the other 4 or 5, top aligned. Centre only the rare statement section.
- **Generous spacing:** sections 96 to 160px apart on desktop (64 to 96px on phones), tighter inside a section.
- **Space and colour, not boxes.** Most content sits straight on the page. Separate sections with space or a switch to the opposite colour. A card is used only when the content really is a separate object (a plan, a coach, a class), and then it has a filled surface (white on grey, `#141414` on black), not a grey outline.

### Section pattern library

| Pattern | Shape | Good for |
| --- | --- | --- |
| **Statement hero** | Huge two-tone headline across 8 to 10 columns, one line of support text, one primary button and a quiet text link; media below or beside, not behind | Most homepages |
| **Split hero with live element** | Headline left, a real product moment right (a schedule card, a booking widget, an app screen) instead of a stock photo | Apps, booking sites, SaaS |
| **Media-first hero** | Full-bleed photo or video with the headline in a clean band or on a dark photo that is already dark (not darkened with a grey overlay) | Gyms, restaurants, real estate |
| **Bento grid** | 4 to 6 cards of *different sizes*, each showing something real (a photo, a big number, a mini UI, a quote), one of them in the accent | Features, "what you get" |
| **Marquee or logo strip** | A slow endless strip of keywords or partner logos | Right after the hero |
| **Sticky scroll story** | Steps scroll past on one side while a media panel stays pinned and changes per step, or cards stack | How it works, programmes |
| **Big number** | One huge figure with a sentence, or 2 to 3 numbers set as type, not in boxes | Proof, results |
| **Editorial list** | Numbered rows with a faint divider, title left, detail right, a hover that slides or fills the row | Services, classes, FAQs, schedules |
| **Horizontal gallery** | A scroll-snapping row of tall photos that bleeds off the right edge | Coaches, work, rooms, products |
| **Comparison or pricing table** | Plans side by side, the recommended one marked with the accent (an accent border, accent button or the opposite colour), not raised | Pricing |
| **Quote** | One large testimonial in display type, or one quote block in the accent colour next to a photo | Social proof |
| **Closing statement** | A short two-tone line in display type with one button, on the page or on a dark photo with an accent glow | End of page |
| **Footer** | A giant wordmark or statement, then a compact row of links, contact and legal | Every site |

Rules: no more than one "cards in a grid" section per page; pricing is a table or a clean row, never three raised cards with a ribbon.

## 8. Details that signal craft

- **Buttons:** 40 to 48px tall, the brand's shape (square on a sharp site, pill on a soft one), primary filled with the accent (or the opposite colour), secondary as text with an arrow or a faint outline. Often an **arrow chip**: a small square or circle with an arrow inside the button. Every button has a real hover (see `motion.md`, Hover library).
- **Navigation:** a slim bar, logo left, 4 to 6 links, one accent button right; links change to the accent or from muted to full colour on hover, the current page marked in the accent.
- **Tags and chips:** small, in the brand's shape, with a dot or square in the accent.
- **Real content everywhere:** real names, prices, times, addresses, photos of the actual place or product. Where content is missing, ask the owner, and meanwhile use clearly marked, realistic placeholders.
- **Icons:** one set, one stroke width (1.5px), sized with the text, used sparingly and never as the main visual of a section.
- **Images:** consistent aspect ratios per section, `next/image` with sizes, the brand's corner (square when they run edge to edge). No outline around photos.

## 9. Motion with variety (see `motion.md`)

These sites never use one effect everywhere. Each page mixes **three to five different scroll reveals** (rise with blur, scale up, slide in from the side, tilt up in 3D, grayscale to colour), each element type has its **own hover** (text roll on buttons, arrow chip swap, colour fill, image zoom, nav colour change), and there is **one signature moment** (a word-by-word headline, a sticky stack, a marquee). On first load only the hero entrance runs. The exact values are in `motion.md`: Scroll reveal library and Hover library.

## The screenshot loop (every phase that builds screens)

Design is checked by looking, not by reading code. Before a phase that builds or changes screens is marked done:

1. **Capture.** Run the dev server, then:
   ```bash
   node <skill-dir>/scripts/screenshot.mjs http://localhost:3000 --out docs/nomsmin/screens
   ```
   It saves full-page screenshots at desktop and phone width, in light and dark, after scrolling through so content that appears on scroll is visible, and lists any console errors. It needs only Node and an installed Chrome, Edge or Chromium. If the agent has its own browser tool, it can use that instead, with the same four views.
2. **Look.** Open every screenshot and check the quickest AI giveaways first: Is the page white, black or a clean grey, or a cream or charcoal tint? Is every block in its own outlined, rounded box? Do the colours look clean and vivid, or dusty? Is the style (shape, type, accent) the same from top to bottom? Then check the ban list, the AI template and the section rules, and answer honestly: *would a designer believe a studio made this?*
3. **Fix and repeat,** at most three rounds. Fix the style system first, then structure, then type, then details.
4. **Show the owner** the final desktop and phone screenshots with a short note of what changed, and record any accepted exceptions in `decisions.md`.

## Done when
- The style system (base, opposite, accent, shape, display type, signature) is written in `decisions.md` and followed on every screen.
- The page is white, black or a clean neutral grey, text is its opposite, and the accent is vivid, unless `decisions.md` records the owner choosing otherwise.
- No outlined, rounded box around every block; the only strong border is the accent on a selected or recommended item.
- No item from the ban list remains, the page does not follow the AI template, no two neighbouring sections share a pattern, and there is at most one card grid per page.
- Hero and section titles use the `display` role with tight tracking, and at least the hero uses a two-tone headline.
- Every button and link has a hover, and the page uses at least three different scroll reveals.
- Light and dark, desktop and phone screenshots all look intentional; no console errors; a real favicon; no tool credits in the site.
