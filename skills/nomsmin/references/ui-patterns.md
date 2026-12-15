# UI patterns

Read in Phases 3, 6 and 7, when building screens. Each pattern says where it applies in a Nomsmin site and how to build it in Next.js. Visual direction comes from Impeccable; motion details (curves, durations, springs) come from Emil's skills (`animate`, `review-animations`). This file says *what* to use and *where*, and those skills refine *how it feels*. When Emil's skills aren't installed, use `motion.md`, so every site still gets considered motion at its level and reduced-motion support. The **Cards** section is the spec for every card in the storefront and the admin.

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

Motion lives in `motion.md`: the three motion levels (Basic, Intermediate, Advanced), the tokens, spring presets, the interaction table, the quiet admin rules and the loop and performance rules. Use its values when Emil Kowalski's skills aren't installed, and keep its level, reduced-motion and performance rules even when they are.

### Reduced motion

See `motion.md` (Reduced motion). It applies to every surface at every level.

## Cards

Cards appear in product grids, dashboard tiles, list widgets and empty states, but **not every block is a card**: marketing sections mostly sit straight on the page (`visual-design.md`). Build cards as **one `Card` component with variants**, from the theme tokens, so every card shares spacing, radius, states and accessibility.

### Anatomy
| Part | Required | Notes |
| --- | --- | --- |
| **Container** | yes | A filled `--surface` background that stands out from the page (white on a grey page, `#141414` on black), **no grey outline by default**; a faint `--border` only where the card sits on the same colour as the page, and an accent border only on the selected or recommended card. Corners from the site's shape choice (`visual-design.md`). Padding `--space-4` (compact) or `--space-5`. Width comes from the grid, never fixed |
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
- Carousels (product rows, testimonials, galleries): Smooothy for drag, snap and momentum, with visible prev/next buttons, keyboard arrows and no autoplay under reduced motion (`motion.md`); plain CSS scroll-snap for simple rows.
- Checkout: minimal fields, address autofill, correct `autocomplete` attributes, a clear total breakdown computed by the server, and an idempotent submit.
