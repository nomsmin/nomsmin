# Motion

Read whenever you build or polish screens: Basic Phases 1 and 2, Intermediate Phases 1, 3, 4 and 5, Advanced Phases 1, 3, 6 and 7 (`blueprint.mjs context` lists the sections). This file says **how much** motion a site gets (its level), **what** moves and **with which values**. Visual direction comes from Impeccable. When Emil Kowalski's skills are installed, their curves, durations and springs win on feel (see "When guidance conflicts" in `SKILL.md`), but the level, the reduced-motion rules and the performance rules below hold either way.

**Why motion matters:** good motion tells people what just happened (the item went into the cart, the panel came from that button, the save worked). Bad motion makes them wait. Every animation here has a job, finishes fast, and can be interrupted.

## Pick a level

Every site gets one motion level. By default it matches the build level (`track` in `decisions.md`: Basic, Intermediate or Advanced), and it is saved as `brand.motion.level` in `blueprint.json`. The owner can change it in the Blueprint's **Brand** tab. Each level includes everything in the level below it.

| Level | For | Tools | Default build level and site type |
| --- | --- | --- | --- |
| **Basic** | Landing pages, portfolios, brochure sites, blogs, simple content sites | CSS only, plus one tiny `Reveal` component. No animation library | Basic build; `content` |
| **Intermediate** | Online stores, booking sites, course and membership sites, busy content sites with many pages | Basic, plus the `motion` package (springs, enter and exit, gestures, shared elements) | Intermediate build; `store`, `booking` |
| **Advanced** | Real web apps: SaaS products, dashboards, editors, platforms people work in all day | Intermediate, plus layout animation, drag and drop, reordering, optimistic updates, live data | Advanced build; `saas` |

Rules for picking:
- Pick from the site type, then let the owner move it up or down one level. Say it in plain words: "Basic keeps the site light and fast, Advanced makes an app feel alive but adds work."
- One site can use two levels: a SaaS product's marketing pages can stay **Basic** while the app behind the login is **Advanced**. Record both when that happens (`motion.level` for the main product, a note in `decisions.md` for the rest).
- The admin panel always follows **Quiet admin** (below), whatever the level. People use it all day, so speed beats show.

## The tokens

Every level uses the same tokens in `theme.css` (generated from the Brand tab, `brand-theme.md`), so components never hard-code a duration, curve or distance.

```css
/* theme.css: motion tokens ("crisp" feel, the default) */
:root {
  --duration-instant: 100ms;  /* press feedback, toggles */
  --duration-fast: 150ms;     /* hover, small exits, tooltips */
  --duration-normal: 200ms;   /* menus, popovers, dialogs */
  --duration-slow: 300ms;     /* view transitions, large panels */
  --duration-sheet: 400ms;    /* sheets and drawers sliding in */
  --duration-enter: 400ms;    /* content entering on load or on scroll */
  --ease-out: cubic-bezier(0.23, 1, 0.32, 1);        /* default for almost everything */
  --ease-in-out: cubic-bezier(0.77, 0, 0.175, 1);    /* things that move across the screen */
  --ease-drawer: cubic-bezier(0.32, 0.72, 0, 1);     /* sheets and drawers */
  --enter-distance: 8px;                             /* how far things travel when they appear */
  --enter-blur: 4px;                                 /* soft blur that clears as things appear */
  --stagger: 40ms;                                   /* gap between items appearing in a row */
  --press-scale: 0.97;                               /* how much buttons shrink when pressed */
}
```

The **Motion feel** setting changes the numbers: **Crisp** (above), **Smooth** (about 20% slower, 6px blur, 60ms stagger) or **Reduced** (almost no movement, for sites whose owners want it calm).

### Spring presets (Intermediate and Advanced)

Springs feel more natural than fixed curves because they keep their speed when interrupted. `blueprint.mjs scaffold` writes these to `src/lib/motion.ts` for Intermediate and Advanced sites. Use them by name instead of making up new numbers in every component.

| Name | Motion settings | Feels like | Use it for |
| --- | --- | --- | --- |
| `snappy` | `{ type: "spring", stiffness: 400, damping: 32 }` | Quick, settles almost without overshoot | Toggles, tab indicators, small controls, chips, counters |
| `smooth` | `{ type: "spring", stiffness: 280, damping: 26, mass: 0.8 }` | Calm, no visible overshoot | Panels, cards, layout changes, shared elements, list reorders |
| `pop` | `{ type: "spring", stiffness: 500, damping: 20 }` | Bouncy, overshoots by about a fifth | Storefront delight only: cart count, wishlist heart, success tick. Never in the admin or app work screens |
| `sheet` | `{ type: "spring", duration: 0.4, bounce: 0 }` | Firm slide with no bounce | Sheets, drawers, bottom sheets |

## Interaction table (every level)

| Interaction | Duration | Easing or spring | What moves |
| --- | --- | --- | --- |
| **Hover** | `--duration-fast` (150ms) | `--ease-out` | Colour, background, border, shadow, and a lift of 2px on clickable cards. Only on devices that really hover: wrap in `@media (hover: hover) and (pointer: fine)`, so phones don't get stuck hover states |
| **Press** | `--duration-instant` (100ms) down, 150ms back | `--ease-out` | `scale(var(--press-scale))` on buttons, `scale(0.98)` on clickable cards, on `:active`. Gives instant "I felt that" feedback |
| **Focus** | Instant | None | A clear focus ring on `:focus-visible`. Never animate the ring in: keyboard users need it at once |
| **Enter** (menus, popovers, dropdowns, tooltips) | `--duration-normal` (200ms); tooltips 150ms | `--ease-out` | Fade from 0 plus `scale(0.96)` to 1, with `transform-origin` at the trigger so it grows out of the button |
| **Enter** (dialogs, page sections, cards) | 200ms for dialogs, `--duration-enter` (400ms) for content | `--ease-out` | Fade plus `translateY(var(--enter-distance))` to 0. Content may also clear from `blur(var(--enter-blur))`. Backdrop fades in over 200ms |
| **Exit** | 150ms (faster than enter) | `--ease-out` | Fade plus a smaller move or `scale(0.98)`. Never block the next action while something leaves |
| **Toasts** | Enter 400ms, exit 200ms | `--ease-out` | Slide in from the screen edge and stack. Stay 4 s, or 6 to 8 s when they carry Undo. Pause the timer on hover and keyboard focus |
| **Sheets and drawers** | Enter `--duration-sheet` (400ms), exit 300ms | `--ease-drawer`, or the `sheet` spring | Slide from the edge. While dragging, follow the finger exactly. On release, close if dragged past about 30% or flicked fast, otherwise spring back |
| **View transitions** | 250 to 300ms | `--ease-out` for crossfades, `--ease-in-out` for a shared element moving | Keep the whole transition under 300ms so navigation never feels slow |
| **Lists appearing** | `--duration-enter` each, `--stagger` apart | `--ease-out` | Stagger only on first load, cap the total delay at about 300ms, and never re-stagger when filtering or paging |
| **Skeletons** | 1.5 to 2 s loop | `ease-in-out` | A soft opacity pulse or shimmer. Stops under reduced motion |

## Scroll reveal library (every level)

Studied Framer templates never use one reveal everywhere: each page mixes **three to five** of these, chosen per section, and never the same one three sections in a row. `<Reveal effect="...">` in the scaffold has all six (`src/styles/motion.css`).

| Effect | Starts from | Duration | Use on |
| --- | --- | --- | --- |
| `rise` (default) | `opacity: 0`, `translateY(32px)`, `blur(8px)` | 600 to 700ms | Headings, text blocks, small groups |
| `scale` | `opacity: 0`, `translateY(24px) scale(0.85)` | 600ms | Stats, chips, small cards, buttons in a group |
| `slide` | `opacity: 0`, `translateX(-48px)` | 700ms | List rows, timeline steps, items in a row (stagger them) |
| `tilt` | `opacity: 0`, `perspective(1200px) translateY(80px) rotateX(20deg)` | 700ms | Big cards and feature panels, one section per page |
| `zoom` | image at `scale(1.08)` inside a wrapper that hides the overflow | 900ms | Photos and media (the image is already visible, it only settles) |
| `colour` | `opacity: 0.5`, `grayscale(1)` | 800ms | Black-and-white photo sets turning to colour |

Plus, used once each at most:
- **Word-by-word headline:** each word rises with a little blur, 40 to 60ms apart (the signature moment).
- **Number count-up:** stats and prices count from 0 when they appear, 800ms to 1.2 s, tabular figures.
- **Scroll-linked:** an image or card scaling from 0.85 to 1 and from 40% opacity as it crosses the screen, or a section pinning while cards stack (marketing pages only, with a still version under reduced motion).
- **Marquee:** a strip of keywords or logos moving slowly (30 to 60 s per loop), pausing off-screen and under reduced motion.

## Hover library (every level)

Every button, link, card and image has a hover, and **different kinds of element get different hovers**. Pick one per element type and keep it the same across the site (all primary buttons the same, all cards the same). Only on devices that really hover.

| Hover | What happens | Use on | Scaffold class |
| --- | --- | --- | --- |
| **Text roll** | The label slides up and out while a copy slides in from below | Primary and secondary buttons, nav buttons | `.roll` |
| **Arrow chip** | A small square or round chip with an arrow inside the button swaps colour, and the arrow leaves right and comes back from the left | Buttons with an arrow, "view all" links | `.chip-arrow` |
| **Colour swap or fill** | The button background changes to the opposite colour or the accent, or wipes in from the left | Primary buttons, plan buttons | `.fill` (set `--fill`) |
| **Nav colour** | Muted to full colour, or to the accent; the current page stays in the accent | Navigation links | (colour transition) |
| **Underline grow** | A 1px line grows under the text from the left | Text links, footer links | `.link-grow` |
| **Image zoom** | The photo scales to 1.06 inside its frame over about 700ms | Cards with photos, galleries, coaches | `.zoom` |
| **Row slide** | A list row shifts right a little and takes the accent, sometimes with an arrow appearing | Editorial lists, schedules, FAQs | `.row-hover` |
| **Lift or glow** | A card lifts 2 to 4px; on dark sites a soft glow in the accent grows under the button | Clickable cards, primary button on dark | `.lift` |

Timing: 300 to 500ms with `--ease-out` for rolls, fills and zooms (slower than a colour change, so they feel smooth), 150 to 200ms for colour alone. Press still scales to 0.97 on top of any hover.

## Basic level

The goal: a landing page that feels finished and alive, with **zero animation library** and nothing that slows the first load.

`blueprint.mjs scaffold` writes the pieces for you:
- `src/styles/motion.css`: the `.enter`, `[data-reveal]`, `.press` and `.lift` utilities below, built only from tokens. Import it in `layout.tsx` right after `theme.css`.
- `src/components/motion/reveal.tsx`: a 30-line client component that reveals content once as it scrolls into view.

What a Basic site gets:

| Moment | How | Values |
| --- | --- | --- |
| **Hero entrance** | Add `className="enter"` and `style={{ "--i": n }}` to the eyebrow, headline, text and buttons, in order | Fade, rise 8px and clear a 4px blur over 400ms, 40ms apart. Whole entrance under about 600ms |
| **Sections on scroll** | Wrap each section's heading and grid items in `<Reveal index={n} effect="...">`, picking different effects from the Scroll reveal library | Once only, when about 10% is on screen. Content already on screen at load never hides |
| **Buttons and links** | `.press` on buttons plus one hover from the Hover library per element type (`.roll` or `.chip-arrow` on buttons, `.link-grow` or a colour change on links) | Press scale 0.97, hovers 300 to 500ms |
| **Clickable cards** | `.lift .press`, plus `.zoom` on the card's photo | Lift 2px on hover, photo zooms to 1.06, 0.98 on press |
| **Header** | Add a border and shadow once the page has scrolled (a class toggled by a small scroll listener, or a CSS scroll-driven animation where supported) | 200ms colour and shadow change, no height jump |
| **Mobile menu** | Sheet from the side or top | `--duration-sheet` in, 300ms out, `--ease-drawer` |
| **FAQ accordion** | `<details>` with `interpolate-size: allow-keywords` and a `::details-content` height transition, where the browser supports it | 250ms `--ease-out`; browsers without support just open instantly, which is fine |
| **Anchor links** | `scroll-behavior: smooth` (inside `prefers-reduced-motion: no-preference`) | Browser default speed |
| **Page to page** | A cross-fade with the View Transitions API where the browser and Next.js version support it; otherwise none | 250ms crossfade |
| **Logo strip or marquee** (optional) | A CSS loop that pauses on hover, off-screen and under reduced motion | 30 to 60 s per loop: slow enough to read |

Basic rules:
- **Only one entrance on first load.** Don't wrap the whole page in a fade or slide (a "page transition" component) on top of the hero's `.enter`: the hero then fades twice and travels double the distance. Page transitions run only when moving between pages, never on the first load.
- **Vary how sections appear.** Don't give every section the same `<Reveal>`. Mix: images settling from `scale(1.04)` to 1, list rows staggering in, numbers counting up, a headline revealing word by word. The same effect three sections in a row reads as a template (`visual-design.md`).
- **Don't fade the main hero image.** It should be visible from the first paint, so the page's load-speed score (LCP) isn't held back. Animate the text and buttons around it.
- **Content must never depend on JavaScript to appear.** The `Reveal` component only hides content after it has loaded and checked the content is below the fold, so search engines, slow phones and failed scripts still see everything.
- One "wow" moment per page at most (a hero entrance, a number counting up, a drawn line). Everything else stays quiet.

```css
/* motion.css (excerpt): Basic utilities, all built from theme.css tokens */
@keyframes nm-enter {
  from { opacity: 0; transform: translateY(var(--enter-distance)); filter: blur(var(--enter-blur)); }
}
.enter { animation: nm-enter var(--duration-enter) var(--ease-out) both; animation-delay: calc(var(--i, 0) * var(--stagger)); }

[data-reveal] {
  transition: opacity var(--duration-enter) var(--ease-out), transform var(--duration-enter) var(--ease-out), filter var(--duration-enter) var(--ease-out);
  transition-delay: calc(var(--i, 0) * var(--stagger));
}
[data-reveal="hidden"] { opacity: 0; transform: translateY(calc(var(--enter-distance) * 2)); filter: blur(var(--enter-blur)); }
```

## Intermediate level

The goal: a store or booking site where every step of buying feels confirmed and smooth, on a mid-range phone.

Add the `motion` package. Keep its cost down with `LazyMotion` and the `m` component (load `domAnimation` for most pages; load `domMax` only on pages that use drag or layout animation), and wrap the app in `<MotionConfig reducedMotion="user">`. Use the spring presets from `src/lib/motion.ts`.

What an Intermediate site adds:

| Moment | How | Values |
| --- | --- | --- |
| **Add to cart** | The button shows a short pending state, then a tick that draws itself (SVG `pathLength` 0 to 1), then returns to its label. The cart count changes with a `pop` | Tick 300ms; badge `pop`; back to the label after about 1.2 s. The cart total itself comes from the server (safety rule) |
| **Cart drawer** | Slides in from the side; each line enters and leaves with `AnimatePresence`; removing a line collapses the gap smoothly | `sheet` spring; lines 200ms fade plus height |
| **Quantity and prices** | Digits roll up or down when the number changes (a number ticker), using tabular numbers so nothing jumps | `snappy`, about 250ms |
| **Product gallery** | Swipe with momentum and snap on phones; crossfade between images; on desktop, hover zoom that follows the pointer | Drag follows the finger exactly; snap with `smooth`; crossfade 200ms |
| **Grid to product page** | The product image moves from the card to its place on the product page (a shared element: `layoutId`, or a view transition with a matching `view-transition-name`) | 300ms, `--ease-in-out` or `smooth` |
| **Filters and sorting** | The results grid crossfades; for 50 items or fewer, items slide to their new places (layout animation) | 200 to 300ms, `smooth`. Never re-stagger |
| **Tabs and segmented controls** | An indicator slides under the active tab (`layoutId`) | `snappy` |
| **Wishlist heart** | Press shrinks it, then it fills and pops | 0.9 press, `pop` on fill |
| **Toasts** | Stack, expand on hover, swipe to dismiss | As in the interaction table |
| **Forms** | An error message grows open below the field; the field gives one small sideways shake on a failed submit | Shake 4px, 3 times, 300ms total. Never shake on every keystroke |
| **Checkout steps** | The progress line fills to the next step; the step content slides a short way in the direction of travel | 300ms `--ease-in-out`, 16px slide |
| **Loading to content** | Skeleton crossfades into the real content with the same size, so nothing jumps | 200ms |
| **Mega menu** | Opens from its trigger with the safe triangle (UI pattern 20), content fades in with a short stagger | 200ms, 20ms stagger |
| **Carousels and sliders** | Product rows, testimonials and galleries that scroll sideways use **Smooothy** (`npm i smooothy`, MIT, one small dependency): drag with momentum, snap, infinite loop, works in any framework. Mount it in a small client component; CSS scroll-snap is the zero-JavaScript fallback for simple rows | Follows the finger exactly; snaps smoothly. Never autoplay with reduced motion on; give prev/next buttons and keyboard arrows |

## Advanced level

The goal: an app people work in all day, where every change of state is easy to follow and nothing ever waits on an animation. This is the level of the best component libraries: things morph instead of popping, lists move instead of jumping, and the app still feels instant.

Load `domMax` (or the full `motion` component) inside the app. Keep heavy tools out of the app shell: GSAP timelines, `<canvas>` effects and three.js scenes belong on marketing pages only, loaded lazily.

What an Advanced app adds:

| Moment | How | Values |
| --- | --- | --- |
| **Lists that change** | New items grow in, removed items collapse out, the rest slide to close the gap (`AnimatePresence mode="popLayout"` plus `layout`) | `smooth`; enter 200ms |
| **Drag to reorder and kanban** | The picked-up item lifts (scale 1.02 and a deeper shadow), follows the pointer exactly, and the others slide aside; on drop it springs into its slot (`Reorder` or your drag library's animated placeholder) | Lift 150ms; settle with `smooth`. Keyboard reordering moves instantly and announces the new position |
| **Open a record** | A card or row grows into its detail panel or dialog (shared `layoutId`), and shrinks back on close | `smooth`, about 300 to 400ms |
| **Optimistic updates** | The change shows at once in a pending style; if the server refuses, it animates back with a short shake and a toast explaining why | Rollback 200ms |
| **Live updates** | A row or tile that changed by itself (another user, a webhook) flashes a soft accent background that fades out | Fade out over 1 to 1.5 s |
| **Numbers and charts** | KPI numbers count to their new value; charts draw in on first load only; live data moves the existing lines and bars instead of redrawing | Count 400 to 600ms; draw 600ms; updates 300ms `--ease-out` |
| **Sidebar and panels** | The sidebar collapses to icons with labels fading out; resizable panels follow the pointer exactly | 200ms; resizing has no easing at all |
| **Inline editing** | Text turns into a field in place, and the save tick draws itself | 150ms; tick 300ms |
| **Success moments** | Finishing onboarding, a first sale or a big milestone gets one celebration (confetti burst or a drawn badge), once, and never for routine saves | Under 1.5 s, skippable, off under reduced motion |
| **Presence** | Live avatars slide in and out; the "typing" dots loop only while someone types | `snappy`; dots pause off-screen and when the tab is hidden |
| **Swipe actions on phones** | Rows swipe to reveal actions and snap open or closed | Follow the finger; snap with `snappy` |

## Quiet admin (every level)

The admin panel and app work screens follow these on top of the level:
- **No animation on things used constantly:** the command menu (at most a 100ms fade), keyboard shortcuts, table sorting, tab switches, filters in admin tables. Instant is the polish there.
- **No bounce.** `snappy`, `smooth` and `sheet` only; `pop` is for the storefront.
- Feedback within 100ms for every action: a pending state, an optimistic change or a toast.

## Effects to use with care

| Effect | Rule |
| --- | --- |
| **Blur** | Only on entering text and small groups, at 4 to 8px, and only while they enter. Never on large images, long lists or anything that updates often: blur is costly on phones |
| **Text effects** (letters appearing, scrambles, word swaps) | One headline per page at most, finishing within about 1 s. Screen readers must get the full text at once (`aria-label` on the wrapper, the animated letters `aria-hidden`) |
| **Drawn lines** (SVG `pathLength`) | Great for ticks, underlines, charts and simple icons. Keep them under 600ms |
| **Scroll-linked effects** (parallax, scrubbed timelines, pinned sections) | Marketing pages only, at most one per page, always with a still version for reduced motion and small screens |
| **Cursor followers, magnetic buttons, tilt** | Desktop with a fine pointer only, small movements (a few pixels or degrees), never on forms or checkout |
| **Canvas and 3D** | Marketing pages only, loaded lazily, with a still image fallback. Cap the pixel ratio at 2 |
| **Ready-made GSAP effects** (Annnimate, Osmo's Vault, similar paid libraries the owner already has) | Marketing pages only, loaded lazily, and only if the owner already pays for the library: Nomsmin never requires them. Emil's rules and this file still set the timing and the reduced-motion version. Never copy pieces out of a paid library into a project the licence doesn't cover |

## Loops and performance

These hold at every level, because motion that drains a phone battery or stutters is worse than none.

- **Animate only `transform` and `opacity`** (plus colour for hover, and `filter` for short blur-ins). Animating `width`, `height`, `top` or `margin` stutters on mid-range phones; use layout animation instead.
- **Every loop pauses when it can't be seen.** Marquees, shimmers, background shapes, typing dots and canvas drawing stop when scrolled off-screen (`IntersectionObserver`, or Motion's `useInView`) and when the tab is hidden (`document.visibilityState`). They stop completely under reduced motion.
- **At most one looping thing in view at a time**, and loops slow enough to ignore (a background drift takes 10 s or more).
- **Never run animation through React state on every frame.** Use CSS, or Motion values (`useMotionValue`, `useSpring`, `useTransform`), so typing and clicking stay instant.
- **Everything can be interrupted.** Use transitions or springs (UI pattern 11), so a menu opened and closed quickly reverses smoothly instead of jumping.
- **Keep UI responses under 300ms.** Only sheets, large panels and shared elements go up to 400 to 500ms. Content entering may take 400ms because nobody is waiting on it.
- **Avoid `ease-in` for things appearing:** it starts slow, so the UI feels laggy right when the user is waiting.
- **Test on a slow phone:** in the browser's dev tools, slow the CPU down 4 times and click through the main flows. Anything that stutters gets simpler.

## Reduced motion

Some visitors turn on "reduce motion" because movement makes them dizzy or sick. Respect it on every surface, storefront and admin, at every level, from Phase 1. Reduced motion means **no movement, not no feedback**: keep colour changes and short fades so people still see that something happened.

```css
@media (prefers-reduced-motion: reduce) {
  :root { --enter-distance: 0px; --enter-blur: 0px; --stagger: 0ms; --press-scale: 1; --duration-slow: 150ms; --duration-sheet: 200ms; }
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    scroll-behavior: auto !important;
  }
  ::view-transition-group(*), ::view-transition-old(*), ::view-transition-new(*) { animation: none !important; }
}
```

- Components that slide, scale or blur switch to a plain fade (or appear instantly). Press `scale()` and hover lifts turn off.
- With Motion, wrap the app in `<MotionConfig reducedMotion="user">` (it drops transform and layout animations and keeps opacity), and use `useReducedMotion()` for anything custom, such as number tickers (show the final number) and drawn ticks (show the tick).
- Turn off parallax, auto-playing carousels and background video, scroll-linked effects, loops, confetti and skeleton shimmer (show a static skeleton).
- Sheets still open and close, but by fading in place or appearing instantly. Dragging still works.
- Test it: turn on reduced motion in the OS (or emulate it in the browser's dev tools) and click through the main flows in the accessibility pass.

## Done when

Check these for the site's level before a phase that built screens is marked done:
- Every button, link and clickable card has hover (on hover devices), press and a visible focus state.
- Hovers come from the Hover library, one per element type (not only a colour change everywhere), and the page uses at least three different effects from the Scroll reveal library.
- Nothing pops in or out: menus, dialogs, toasts and sheets enter and leave as in the interaction table. (Advanced: lists, records and drag too.)
- No component hard-codes a duration, curve or spring: tokens and the presets in `src/lib/motion.ts` only.
- Every loop pauses off-screen and when the tab is hidden.
- Reduced motion tested on the main flows.
- The main flows stay smooth with the CPU slowed 4 times.
