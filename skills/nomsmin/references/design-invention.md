# Design invention: a new design every time

Read this in Phase 0, after the setup questions, and again in Phase 1 before the first screen. It turns "a good site" into "this business's site": the same prompt twice should never give the same design.

The idea in one line: Nomsmin keeps a library of styles studied from top Framer templates, rolls the **design dice** to pick a few, and **invents** new sections from their ingredients, shaped by a concept written for this business. Nothing is copied.

## 1. Who decides (in this order)

1. **What the user asked for, always.** Colours, fonts, corner shape, logo, light, dark or both, a gallery or filterable gallery, a section they want or don't want. If they said it, it's locked.
2. **The brand:** their logo, existing site or materials (colours can be taken from the logo).
3. **The concept** (section 3).
4. **The styles and the invent step** fill only what's still open.

Styles never carry colour codes. They describe colour *patterns* (dark or light base, where the accent goes, colour moments, image treatment), and those patterns are applied with the site's own brand colours. If the brand is navy and orange and a style says "black with a neon accent on numbers", the site gets navy with orange numbers.

## 2. The flow

1. **Tags.** Write 4 to 8 tags for the site: business type, audience, mood (`gym, fitness, strength, dark, bold`). Use the words the style library uses; run `styles.mjs list` to see them.
2. **Concept** (section 3). Write it before picking styles, so the styles serve the idea, not the other way round.
3. **Roll the dice:**
   ```bash
   node <skill-dir>/scripts/styles.mjs pick --tags gym,fitness,dark --project <project-dir>
   ```
   It picks 3 styles (A, B, C) weighted by matching tags and user ratings, avoids repeating recent picks on this machine, prints each style's colour pattern, shape, type, signature, motion and human touches, lists every section's ingredients side by side, and saves the roll to `docs/nomsmin/design-mix.json`. If the library has few styles for this kind of site, it says so and picks the rest for variety: say so to the user, and lean harder on the concept.
4. **Invent** (section 4): 3 new ideas for the hero and for 2 other key sections.
5. **Check** every idea against the 5 checks (section 5).
6. **Show 3 directions** in the Blueprint's Brand tab (section 6). The user picks one, mixes ("A's hero with C's pricing"), or says "surprise me".
7. **Lock it in:** write the chosen direction to `decisions.md` under `## Design` (concept, mix, the recipe for each invented section, the signature moment, human touches) and to `docs/nomsmin/style.json` in the style format (`styles/style-001.json` shows it; colours as roles, never codes). Check it with `styles.mjs validate docs/nomsmin/style.json`.
8. **Build** it in Phase 1 (first screen) and Phases 6 and 7 (the rest), with the screenshot loop from `visual-design.md`.

"Reroll the hero" or "reroll everything" later means: roll again (`pick` with a new seed), invent again for those sections only, keep everything else.

In **Basic** builds, invent only the hero and one other section. In **Intermediate** and **Advanced**, invent the hero and 2 to 3 sections. Everything else uses calm patterns from the picked styles, so the special parts stand out.

## 3. The concept

One sentence plus a visual idea, drawn from the business itself, not from design trends. Every later choice must fit it.

- A read-along audiobook platform: *"Reading as a performance: the page is the stage, the voice is the spotlight."* Visual idea: the line being read glows while the page scrolls like a teleprompter.
- A school: *"A notebook that grows with you."* Visual idea: ruled-paper sections, handwritten notes in the margins, progress drawn like pencil marks.
- A strength gym: *"Every rep is logged."* Visual idea: a training-log look, mono labels, running totals, numbers that count up.

Ask the user one question if it helps ("What do your best customers say about you?"), otherwise write it yourself and mark it `(assumed)`.

## 4. Inventing a section

For each key section, start from the picked styles' versions of it (the `pick` output lists them side by side) and the ingredient recipes (`styles.mjs ingredient <id>`, or `styles/ingredients.json`).

Write **3 ideas**. Each one:
- borrows at least one ingredient (layout, media, type, motion or interaction) from **at least 2** of the picked styles,
- adds **one twist from the concept**, which is what makes it this business's section,
- names where each part came from ("layout from A, clip grid from B, cursor spotlight from the concept").

Example, a hero for a read-along audiobook platform from three styles:
- **From A** (type-only giant): the headline is the main element.
- **From B** (full-bleed media): media fills the screen, upgraded to video.
- **From C** (photo grid): the video becomes a slow grid of book-reading clips.
- **Twist from the concept:** the headline words drift across the front like lines being read, and the cursor works as a spotlight that brightens the clip under it.

Then keep the strongest idea (or show all three as directions). Never pick the idea that's closest to one source.

## 5. The five checks

Every invented section must pass all five before it's shown or built:

1. **Not a copy.** No single source style provides more than about half of it, and nothing is lifted from a template: no copied text, images, code or exact layout. Framer templates are paid products; ideas are fine, reproductions are not.
2. **Works on a phone.** Every cursor or hover idea has a touch version (each ingredient lists its phone version).
3. **Fast.** At most one heavy effect (video, canvas, many images) per section. Video is muted, compressed, has a poster frame and pauses off screen. The hero keeps LCP under 2.5 seconds.
4. **Readable.** Text over media keeps WCAG AA contrast, with a layer behind the text if needed. Font sizes follow the type scale.
5. **Respects reduced motion.** With motion turned off it's a beautiful still version, not a broken one (each ingredient lists its reduced-motion version).

If an idea fails a check, fix it or drop it. Don't ask the user to accept a slow or unreadable section.

## 6. Showing the directions

Add the 3 directions to `blueprint.json` under `"design"`, then run `blueprint.mjs render`. The Brand tab shows them as cards above the brand editor:

```json
"design": {
  "concept": "Reading as a performance: the page is the stage, the voice is the spotlight.",
  "mix": ["style-003", "style-009", "style-001"],
  "chosen": null,
  "directions": [
    {
      "name": "Spotlight Stage",
      "summary": "Dark stage, clip grid hero, glowing current line.",
      "sections": { "hero": "Giant headline over a slow clip grid; the cursor is a spotlight (A type, B media, concept twist)", "library": "Day-rail of today's listening, then the shelf (C layout)" },
      "signature": "The line being read glows while the page scrolls like a teleprompter",
      "human_touches": ["Margin notes from narrators", "A 'now reading' live dot"],
      "type": "Tight grotesk headlines with one italic serif line",
      "shape": "soft"
    }
  ]
}
```

Each direction uses the site's brand colours (or the colours the user picked). When the user chooses, set `"chosen"` to its name and lock it in (section 2, step 7).

## 7. One signature moment

Each site gets one interaction built only for this business, not taken from the library: the thing people remember and screenshot. Everything around it stays calm. It comes from the concept (the glowing read-along line, the pencil-mark progress bar, the rep counter). It still passes the five checks.

## 8. Human touches

Pick 2 or 3 per site, from the picked styles' `human_touches` or this list:

- An element that breaks the grid on purpose: overlapping a section edge, slightly rotated, or off-centre.
- A hand-drawn mark: an underline, a circle around one word, an arrow in the margin (SVG).
- Real photography direction: real people and places, never stock-looking smiles. Say what each photo should show.
- A typographic detail: margin notes, footnotes, big numbers with real units, a running counter.
- A playful line where nobody expects it: the 404 page, the footer, an empty state, a loading message.
- A founder's or owner's note, signed.
- Instruction chips that invite play ("Drag to pull the ribbon").
- A real status: open now, on air now, seats left today.

## 9. Words: the ban list

AI copy makes a well-designed site feel generated. Before finishing any page, check the copy:

- **Banned words:** elevate, unlock, unleash, seamless, empower, revolutionize, cutting-edge, game-changer, next-level, supercharge, effortless, world-class, leverage, synergy, journey (unless it's travel), "in today's fast-paced world", "look no further", "we've got you covered".
- **Banned shapes:** three-fragment slogans ("Fast. Simple. Powerful."), every heading as a question, every paragraph opening with "At [Brand], we...".
- **Instead:** use the business's real details: real prices, place names, hours, numbers, product names and the owner's own words. Write like the owner talking to one customer. Ask the user for 2 or 3 real facts if you have none, and mark invented ones as placeholders to replace.

## 10. Live Framer research (optional, costs more)

The style library is the default because it's free and works in every agent. If the user wants fresh research for this site, offer it once in Phase 0: *"Want me to study a few current Framer templates for this kind of site first? It takes longer and uses more credits."* Only on a yes, and only if the agent can browse and take screenshots:

| Level | Keywords | Templates per keyword |
| --- | --- | --- |
| Basic | 1 | 3 |
| Intermediate | 2 | 3 |
| Advanced | 3 to 5 | 3 |

Search Framer's marketplace for each keyword, open the top results' live previews, capture desktop and phone with `scripts/screenshot.mjs`, and describe each in the style format (sections as ingredients, colour as patterns, no colour codes). Write them to `docs/nomsmin/design-brief.md` and use them as extra letters in step 4. Never run it twice for the same site: the brief is saved. The same rule applies: ideas, never copies.

## 11. Feedback and saving

At the end of Phase 1 (and whenever the user says they love or hate the design), ask: *"Rate this design 1 to 5? Want to send the rating to the Nomsmin team to improve the styles?"*

- To keep an approved design for their own future sites: `styles.mjs save <project-dir>` copies `docs/nomsmin/style.json` into their local library (`~/.nomsmin/styles/`). It's never shared.
- To send feedback, only on a yes: run `styles.mjs feedback <project-dir> --rating N --comment "..."`. It shows exactly what would be shared (the style ids, tags, rating, comment and Nomsmin version, with emails, links and phone numbers removed, and no site name or code) and prints a pre-filled GitHub issue link. Show the user the text and the link; they open it and press Submit. Never send anything without that yes, and never send it any other way.

## 12. Nomsmin learns from every pick

The design dice get better the more they're used, on the owner's own computer only:

- When the owner picks a direction in the Brand tab, run `styles.mjs chose <project-dir> --letter B`. The picked style gains weight for sites with the same tags; the ones shown but not picked lose a little.
- When the site is finished, run `styles.mjs rate <project-dir> --rating 1-5` (ask the owner for the number). Good ratings lift that style in future picks; poor ones lower it.
- `styles.mjs learned` shows what has been learned, in plain words. It all lives in `~/.nomsmin/style-learning.json`, is never sent anywhere, and can be deleted at any time. Sharing with every Nomsmin user is the separate, opt-in `feedback` step above.

## 13. Teaching Nomsmin a new style

The library grows by studying real, well-made sites. To add one:

1. `styles.mjs coverage` lists the kinds of site with fewer than two styles. Study one of those first.
2. Pick a top template or a real site of that kind (paid Framer templates work well: their public live previews are free to look at; nothing is bought or copied).
3. Open the live preview on desktop and phone (`scripts/screenshot.mjs`). Note the hero, every section in order, the type, the shapes, how colour is used (as roles, never codes), the motion, and one or two things that make it feel made by a person.
4. `styles.mjs new <url> --name "Short Name" --tags kind,kind,audience,mood,base,...` drafts the file with the next free id. Fill every TODO in the style format; reuse ingredients from `ingredients.json`, and add a new one (with its phone, speed and reduced-motion versions) only when nothing fits.
5. `styles.mjs validate` must pass, and `styles.mjs pick --tags <its kind>` should now offer it.
6. The rule is the same as for every design: **learn the patterns, never copy** the template's code, images, text or exact layout.

## Done when

- [ ] The concept is written and every invented section fits it.
- [ ] The user's choices and brand are applied; styles filled only what was open.
- [ ] 3 directions were shown (or the user said "you decide"), and the chosen one is in `decisions.md` and `style.json`.
- [ ] Every invented section passed the five checks.
- [ ] One signature moment and 2 or 3 human touches are built.
- [ ] The copy passes the ban list.
- [ ] The user was offered the rating question.
