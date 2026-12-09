# UI patterns

Read in Phases 3, 6 and 7, when building screens. Each pattern says where it applies in a Nomsmin site and how to build it in Next.js. Visual direction comes from Impeccable; motion details (curves, durations, springs) come from Emil's skills (`animate`, `review-animations`). This file says *what* to use and *where*, and those skills refine *how it feels*.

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

## Admin-specific defaults
- Tables: sticky header, column visibility, density toggle, row click opens detail, bulk-select checkbox column, empty and error states, and tabular numbers.
- Forms: inline validation from the shared Zod schema, a save bar that appears on change, a warning about unsaved changes on navigation, and keyboard save (⌘S / Ctrl+S).
- Destructive actions: undo toast where reversible, typed confirmation where not (permanent purge, deleting an admin).
- Feedback: every action gets visible feedback within 100 ms (optimistic state, pending state or toast).

## Storefront-specific defaults
- Product cards: image with BlurHash, balanced title, tabular price, and a fast add-to-cart with optimistic cart count.
- Checkout: minimal fields, address autofill, correct `autocomplete` attributes, a clear total breakdown computed by the server, and an idempotent submit.
