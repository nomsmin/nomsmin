# UI patterns

Read in Phases 3, 6 and 7, when building screens. Each pattern says where it applies in a Nomsmin site and how to build it in Next.js. Visual direction comes from Impeccable; motion details (curves, durations, springs) come from Emil's skills (`animate`, `review-animations`). This file says *what* to use and *where*, and those skills refine *how it feels*. When Emil's skills aren't installed, use the **Motion defaults** below, so every site still gets considered motion and reduced-motion support. The **Cards** section is the spec for every card in the storefront and the admin.

Use a pattern where it earns its place. A pattern that doesn't fit the screen is noise. Emil's `remove-animations` skill exists for a reason.

| # | Pattern | Where in Nomsmin | How |
| --- | --- | --- | --- |
| 1 | **Skeleton loaders** | Admin tables, dashboard tiles, product grids | `loading.tsx` + `<Suspense>` with skeletons shaped like the real content, so the layout doesn't jump. No spinners for page-level loads |
| 2 | **Optimistic updates** | Toggles (publish, mark special), status changes, reordering, chat | React `useOptimistic` or TanStack Query `onMutate`. Roll back on server error with a toast. Never for payments or refunds |
| 3 | **Command menu** | Admin everywhere (⌘K / Ctrl+K) | `cmdk`. Server-side search filtered by permission. Includes actions, not just navigation |
| 4 | **Shortcut hints** | Admin buttons, menus, command menu items | `<kbd>` hints in tooltips and menu rows. Show ⌘ on Mac and Ctrl elsewhere. Keep the shortcut set small and documented in the admin manual |
| 5 | **Undo toasts** | Delete, archive, bulk actions, ban | Sonner toast with an Undo action. Pairs with soft delete. Prefer undo over "Are you sure?" dialogs for reversible actions |
| 6 | **Stale-while-revalidate** | Dashboard stats, lists, storefront data | TanStack Query / SWR on the client. `Cache-Control: s-maxage, stale-while-revalidate` on cacheable responses. ISR for catalogue pages |
| 7 | **Pre-rendering** | Storefront pages, product pages, posts | Static generation or ISR with on-demand revalidation on admin edit. `<Link>` prefetch for likely next pages |
| 8 | **BlurHash placeholders** | Product images, media library, hero images | Generate BlurHash or ThumbHash on upload (job), store it on `media`, pass as `blurDataURL` with `placeholder="blur"` in `next/image` |
| 9 | **View transitions** | Product grid to product page, admin list to detail | View Transitions API (React `<ViewTransition>` / Next.js view transitions where available). Progressive enhancement: works without it |
| 10 | **Swipe-to-dismiss sheets** | Mobile filters, cart drawer, mobile admin actions | A drawer component with drag-to-dismiss and velocity-based close (check `pick-ui-library` / `apple-design`). Must also close on Escape and backdrop tap |
| 11 | **Interruptible animations** | Any UI that can be re-triggered quickly (menus, toggles, drawers) | CSS transitions (retarget mid-flight) or springs via `motion`, not keyframe animations that must finish. Emil's `animate` covers this |
| 12 | **Predictive back** | Mobile web / PWA, sheets and dialogs | Back closes the top-most sheet or dialog instead of leaving the page (push a history entry on open). Preserve scroll and filters on back. Android predictive-back animation in a PWA where supported |
| 13 | **Hit slop** | Small icon buttons, table row actions, close buttons | Expand the tappable area to at least 44×44 px with padding or a `::before` overlay, without changing the visual size |
| 14 | **Safe area insets** | Mobile bottom bars, sheets, sticky checkout button | `viewport-fit=cover` + `env(safe-area-inset-*)` padding. Test on a notched phone (Emil's `mobile-native`) |
| 15 | **One-time code autofill** | Login 2FA, email or phone verification | `input-otp` with `autocomplete="one-time-code"` and `inputmode="numeric"`. WebOTP API for SMS where supported. Paste fills all boxes |
| 16 | **Tabular numbers** | Prices, totals, stats tiles, tables, timers | `font-variant-numeric: tabular-nums` (Tailwind `tabular-nums`), so digits don't jiggle when values change. Right-align numeric columns |
| 17 | **Balanced headlines** | Hero titles, product names, section headings | `text-wrap: balance` for headings, `text-wrap: pretty` for paragraphs |
| 18 | **Continuous corners** | Cards, buttons, images, app icons | `corner-shape: squircle` where supported, with normal `border-radius` as the fallback. Keep the radius scale in design tokens |
| 19 | **Idempotency keys** | Checkout, payment, any "submit once" form (refunds, bulk actions) | The client generates a key per submit attempt, the server stores it with a unique constraint, and a resubmit returns the first result. Plus a disabled button while pending |
| 20 | **Amazon safe triangle** | Mega menus, nested dropdowns, category flyouts | Keep a submenu open while the pointer moves diagonally toward it (menu-aim / pointer grace area). base-ui menus handle submenus; for custom flyouts, implement the triangle check |

## Motion defaults

Use these when Emil Kowalski's skills aren't installed (`check-companions.mjs` says so). If they are installed, their values win (see "When guidance conflicts" in `SKILL.md`), but keep the reduced-motion rules below either way. The values live as tokens in `theme.css` (`brand-theme.md`), so components never hard-code a duration or a curve.

**Why these numbers:** motion should confirm what just happened, not make people wait. Small things move fast, big surfaces move a little slower, things leave faster than they arrive, and anything used dozens of times a day barely animates at all.

```css
/* theme.css: motion tokens */
:root {
  --duration-instant: 100ms;  /* press feedback, toggles */
  --duration-fast: 150ms;     /* hover, small exits, tooltips */
  --duration-normal: 200ms;   /* menus, popovers, dialogs, cards entering */
  --duration-slow: 300ms;     /* view transitions, large panels */
  --duration-sheet: 400ms;    /* sheets and drawers sliding in */
  --ease-out: cubic-bezier(0.23, 1, 0.32, 1);        /* default for almost everything */
  --ease-in-out: cubic-bezier(0.77, 0, 0.175, 1);    /* things that move across the screen */
  --ease-drawer: cubic-bezier(0.32, 0.72, 0, 1);     /* sheets and drawers */
  --enter-distance: 8px;                             /* how far things travel when they appear */
}
```

| Interaction | Duration | Easing or spring | What moves |
| --- | --- | --- | --- |
| **Hover** | `--duration-fast` (150ms) | `--ease-out` | Colour, background, border, shadow. Only on devices that really hover: wrap in `@media (hover: hover) and (pointer: fine)`, so phones don't get stuck hover states |
| **Press** | `--duration-instant` (100ms) down, 150ms back | `--ease-out` | `scale(0.97)` on buttons, `scale(0.98)` on clickable cards, on `:active`. Gives instant "I felt that" feedback |
| **Enter** (menus, popovers, dropdowns, tooltips) | `--duration-normal` (200ms); tooltips 150ms | `--ease-out` | Fade from 0 plus `scale(0.96)` to 1, with `transform-origin` at the trigger so it grows out of the button |
| **Enter** (dialogs, cards, page sections) | 200ms | `--ease-out` | Fade plus `translateY(var(--enter-distance))` to 0. Backdrop fades in over 200ms |
| **Exit** | 150ms (faster than enter) | `--ease-out` | Fade plus a smaller move or `scale(0.98)`. Never block the next action while something leaves |
| **Toasts** | Enter 400ms, exit 200ms | `--ease-out` | Slide in from the screen edge (`translateY(100%)` to 0) and stack. Stay 4 s, or 6 to 8 s when they carry Undo. Pause the timer on hover and keyboard focus |
| **Sheets and drawers** | Enter `--duration-sheet` (400ms), exit 300ms | `--ease-drawer`, or a spring with no bounce (Motion: `{ type: "spring", duration: 0.4, bounce: 0 }`) | Slide from the edge. While dragging, follow the finger exactly. On release, close if dragged past about 30% or flicked faster than about 0.4 px/ms, otherwise spring back |
| **View transitions** | 250 to 300ms | `--ease-out` for crossfades, `--ease-in-out` for a shared element moving (product image grid to page) | Set on `::view-transition-old(*)` and `::view-transition-new(*)`. Keep the whole transition under 300ms so navigation never feels slow |
| **Lists appearing** | 200ms each, 30 to 50ms apart | `--ease-out` | Stagger only on first load, cap the total at about 300ms, and never re-stagger when filtering or paging |
| **Skeletons** | 1.5 to 2 s loop | `ease-in-out` | A soft opacity pulse or shimmer. Stops under reduced motion |

**Rules that hold everywhere:**
- Animate only `transform` and `opacity` (plus colour for hover). Animating `width`, `height`, `top` or `margin` stutters on mid-range phones.
- Keep UI responses under 300ms. Only sheets and large panels go up to 400 to 500ms.
- Avoid `ease-in` for things appearing: it starts slow, so the UI feels laggy right when the user is waiting.
- Use transitions (or springs) for anything that can be re-triggered mid-flight (pattern 11), so it reverses smoothly instead of jumping.
- No animation on things people use constantly: the command menu, keyboard shortcuts, table sorting, tab switches in the admin. Instant is the polish there.
- No bounce on work tools. A little bounce (Motion `bounce: 0.1` to `0.2`) is fine only for a playful storefront moment, like the cart count after add-to-cart.

### Reduced motion

Some visitors turn on "reduce motion" because movement makes them dizzy or sick. Respect it on every surface, storefront and admin, from Phase 1. Reduced motion means **no movement, not no feedback**: keep colour changes and short fades so people still see that something happened.

```css
@media (prefers-reduced-motion: reduce) {
  :root { --enter-distance: 0px; --duration-slow: 150ms; --duration-sheet: 200ms; }
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    scroll-behavior: auto !important;
  }
  ::view-transition-group(*), ::view-transition-old(*), ::view-transition-new(*) { animation: none !important; }
}
```

- Components that slide or scale switch to a plain fade (or appear instantly). Press `scale()` and hover lifts turn off.
- With Motion, wrap the app in `<MotionConfig reducedMotion="user">` (it drops transform and layout animations and keeps opacity), and use `useReducedMotion()` for anything custom.
- Turn off parallax, auto-playing carousels and background video, scroll-linked effects and skeleton shimmer (show a static skeleton).
- Sheets still open and close, but by fading in place or appearing instantly. Dragging still works.
- Test it: turn on reduced motion in the OS (or emulate it in the browser's dev tools) and click through the main flows in Phase 7's accessibility pass.

## Cards

Cards appear everywhere in a Nomsmin site: product grids, dashboard tiles, list widgets and empty states. Build them as **one `Card` component with variants**, from the theme tokens, so every card shares spacing, radius, states and accessibility.

### Anatomy
| Part | Required | Notes |
| --- | --- | --- |
| **Container** | yes | `--surface` background, `--border` 1px border (shadows give way to borders in dark), `--radius-lg`, padding `--space-4` (compact) or `--space-5`. Width comes from the grid, never fixed |
| **Media** | no | Fixed aspect ratio (1:1 or 4:5 for products, 16:9 for posts) so it never jumps, `next/image` with BlurHash (pattern 8), radius matching the card's inner corners |
| **Header** | yes | Title (`text-wrap: balance`, clamp to 2 lines), optional eyebrow or meta line, optional badge top-right |
| **Body** | no | The content: price, value, rows or description |
| **Footer / actions** | no | At most one primary action plus one or two icon actions, each with 44×44 px hit slop (pattern 13) |

**Clickable cards:** the title is the one real link, stretched over the whole card with a `::after` overlay (`position: absolute; inset: 0`). Secondary buttons sit above it (`position: relative; z-index: 1`). Never wrap the card in an `<a>` that contains buttons; nested interactive elements break keyboards and screen readers.

### Variants
- **Product** (storefront): media with BlurHash, title, price in `tabular-nums` (sale price first, original struck through with screen-reader text "was"), badges (Sale, Low stock, Sold out) in words not just colour, a fast add-to-cart with an optimistic cart count, and a wishlist icon button. Sold out: media dims, the button becomes "Notify me", and the card stays readable and clickable.
- **Stat** (admin dashboard): label ("Sales today"), big value in `tabular-nums`, change against the previous period with an arrow **and** text ("+12% vs last 7 days"), an optional sparkline (`aria-hidden`, the text already says it), and "today" in the site's timezone. The whole tile links to the filtered report. If the viewer lacks the permission, the server doesn't send the tile at all.
- **List** (dashboard widgets, recent orders, latest sign-ups): title with a count and "View all", then 5 to 8 rows (icon or avatar, main text, secondary text, a right-aligned value or time). Each row opens its detail. Rows are a real `<ul>`.
- **Empty**: a small icon, one line saying what will appear here, one line on how to get it, and one primary action only if the viewer may take it ("Add your first product"). Three kinds, worded differently: nothing yet (invite the first action), no results for this filter (offer "Clear filters"), and failed to load (that's the error state below). Never fill an empty card with fake data on a live site.

### States
| State | Looks like | How |
| --- | --- | --- |
| **Loading** | A skeleton with the same parts, size and media ratio as the real card | Rendered by `loading.tsx` or a `<Suspense>` fallback. `aria-busy="true"` on the region, no layout shift when the real card arrives, pulse stops under reduced motion |
| **Hover** | Border shifts to a stronger shade and the shadow rises one step; product images zoom to at most `scale(1.03)` inside the media box | 150ms `--ease-out`, only under `(hover: hover)`. Never put information only on hover |
| **Focus** | A 2px `--focus` ring around the whole card, offset from the border | `:focus-visible` on the stretched link, drawn on the card with `:has(a:focus-visible)` or `:focus-within` |
| **Pressed** | `scale(0.98)` | 100ms on `:active`, clickable cards only, off under reduced motion |
| **Selected** | 2px `--primary` border plus a check mark | For bulk select and pickers (plans, addresses, shipping). Use a real checkbox or `role="radio"` / `aria-checked`, never colour alone |
| **Disabled** | Lower contrast, no hover or press, and a visible reason ("Sold out", "Upgrade to use") | `aria-disabled="true"`. Keep it focusable when the reason matters, so keyboard users can read why |
| **Error** | The body is replaced by a short message and a Retry button; the rest of the page keeps working | A per-card error boundary, subtle `--danger` border, the message in an `aria-live="polite"` region. Log the real error; show the visitor a plain one |

### Accessibility
- Use `<article>` for a standalone card (a product, a post), and put grids of cards in a `<ul>` with each card in an `<li>`, so screen readers announce "list, 12 items".
- The title is a heading at the right level for the page outline (usually `h2` or `h3`), and the stretched link's name is the title, never "Read more" or "View".
- Images: `alt` is the product name, or empty (`alt=""`) when the title right below already says it.
- Every icon-only button has an `aria-label` ("Add Silver ring to wishlist"), and every hit area is at least 44×44 px.
- Status, sale and stock are shown in words or icons as well as colour, and every text and border pair passes contrast in light and dark (`brand-theme.md`).
- Keyboard order: the card's link first, then its secondary actions. Selectable cards toggle with Space.
- Prices read correctly: "Sale price 20 dollars, was 30 dollars", using visually hidden text.
- Stat values that refresh in the background don't announce every change; only user-triggered results are announced.

## Admin-specific defaults
- Dashboard: stat, list and empty cards from **Cards** above, each with its own loading and error state.
- Tables: sticky header, column visibility, density toggle, row click opens detail, bulk-select checkbox column, empty and error states, and tabular numbers.
- Forms: inline validation from the shared Zod schema, a save bar that appears on change, a warning about unsaved changes on navigation, and keyboard save (⌘S / Ctrl+S).
- Destructive actions: undo toast where reversible, typed confirmation where not (permanent purge, deleting an admin).
- Feedback: every action gets visible feedback within 100 ms (optimistic state, pending state or toast).

## Storefront-specific defaults
- Product cards: the product variant in **Cards** above (image with BlurHash, balanced title, tabular price, a fast add-to-cart with optimistic cart count).
- Checkout: minimal fields, address autofill, correct `autocomplete` attributes, a clear total breakdown computed by the server, and an idempotent submit.
