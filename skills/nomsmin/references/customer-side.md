# Customer side: account area, emails, legal, SEO, accessibility, localisation

Read in Phase 7.

## Customer account area
- Sections appear based on what the site sells: **Orders** (status, invoice download, reorder), **Downloads** (digital), **Bookings** (reschedule or cancel within the window), **Courses** (progress, certificates), **Subscriptions** (plan, next renewal, update payment method via the provider's portal, cancel), **Addresses**, **Profile**.
- **Security:** change password, active sessions with "sign out everywhere", optional 2FA for customers.
- **Privacy** (core for EU audiences, optional otherwise): download my data, delete my account (a confirmation step, a grace period, then anonymisation that keeps legally required invoices).
- Every account query is scoped to the signed-in user **on the server**. Test that user A can't read user B's order by changing the ID in the URL.

## Transactional emails
- Templates live in `email_template` (editable in admin, per locale) and are rendered with React Email or MJML from a base layout carrying the brand.
- Core set: verify email, password reset, welcome, order received, order paid / confirmation with invoice, shipped with tracking, refund issued, booking confirmation and reminder, course enrolment, certificate issued, subscription renewal, failed renewal, data export ready.
- Sent by outbox handlers, never inline in requests.
- **Deliverability:** give the owner the exact DNS records for SPF, DKIM (from the email provider) and DMARC (start with `p=none` and a reporting address, then tighten). Send from a subdomain such as `mail.example.com`.

## Legal pages
- Privacy policy, terms of service, refund and returns policy, cookie policy, plus shipping policy for physical goods. Create them as editable pages with sensible starter text, and tell the owner plainly that these need review by someone qualified for their country.
- A cookie consent banner with real choices (necessary / analytics / marketing). Nothing non-essential loads before consent. Store the consent record.

## Technical SEO
- `generateMetadata` on every page: title, description, canonical URL, Open Graph and Twitter cards. Use the SEO fields from products, categories and posts.
- `sitemap.ts` (products, categories, pages and posts that are published and not expired), `robots.ts` (block `/admin`, `/account`, `/api`, preview URLs).
- Structured data (JSON-LD): `Product` with offers, `BreadcrumbList`, `Organization`, `Article`, `Course` and `Event` where relevant.
- Dynamic OG images (Satori / `next/og`) for products and posts.
- Clean URLs, one URL per piece of content, and 301s for renames (`content.md`).
- Static generation or ISR for catalogue pages, with on-demand revalidation when an admin edits.

## Accessibility pass
- Keyboard: everything reachable and operable, a visible focus ring, no focus traps except inside open dialogs, and a skip link.
- Semantics: real buttons and links, labelled form fields, error messages tied to fields (`aria-describedby`), headings in order, images with alt text.
- Contrast: WCAG AA at least. Don't rely on colour alone.
- Motion: respect `prefers-reduced-motion`.
- Check with axe (Playwright + `@axe-core/playwright`) on key pages in CI, plus a manual keyboard run.
- Admin panel too: staff with disabilities exist.

## Customer site search
- Postgres full-text search (`tsvector` with a GIN index) over products, categories and posts. Add `pg_trgm` for typo tolerance. Move to a search service only if the catalogue is large.
- Debounced search-as-you-type with keyboard navigation of results, and a dedicated results page with filters.
- Search queries are logged (anonymised) to show "searches with no results" in admin.

## Localisation, languages and currency
- **Multi-language (optional):** `next-intl` or similar, locale in the URL (`/bn/...`), translated content fields for products and pages, `hreflang` tags.
- **Bangla and other scripts:** fonts covering the script, self-hosted (Noto Sans Bengali, Hind Siliguri, Anek Bangla). Line-height tuned for Bengali conjuncts. Test long Bangla strings in buttons and tables (Emil's `break-ui` skill helps).
- **Numbers and currency:** always via `Intl.NumberFormat` with the locale and currency, for example `bn-BD` + `BDT` gives ৳ with Bangla digits, while `en-BD` gives Latin digits. Let the owner choose. Use tabular numbers in tables.
- **Multi-currency (optional):** prices stored per currency or converted with a stored rate. The charge currency must match what the gateway supports. Never convert at display time without telling the customer what they'll be charged.
- **Dates:** stored in UTC, displayed in the site or customer timezone with `Intl.DateTimeFormat`.
