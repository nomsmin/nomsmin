# Website content: components, page composer, menus, branding, revisions

Read in Phase 6 (and the Content plan section in Phase 0). The goal: the site owner can change their website without a developer, and can't break it while doing so.

## Content plan (start in Phase 0)

Real words and photos are where most small-site projects stall, so they start on day one, in parallel with the build. Draft `docs/nomsmin/content-plan.md` from the blueprint's pages:

| Page | Section | What it needs (text, photos, prices, FAQs) | Who provides it | Status |
| --- | --- | --- | --- | --- |

- **Who provides it:** the owner (facts only they know: prices, story, team, policies), Nomsmin (a first draft the owner edits), or a photographer.
- **Tone:** three words for how the site should sound (for example "warm, plain, expert"), written at the top and used for every draft.
- **Photos:** the owner's own or properly licensed (stock sites with a commercial licence, a photographer's release). Never images copied from other sites. Record the source next to each one.
- Nomsmin's drafts are marked as drafts until the owner approves them. The launch check fails on any placeholder left (`launch-check.md`, 2c).

## Component library
- Site sections are React components (Hero, Feature grid, Product carousel, Testimonials, FAQ, CTA, Rich text, Image + text, Category grid, Newsletter, Embed). Each one is built once, styled from the design tokens, and accessible.
- Each component has a **Zod schema for its props** and a **schema version number**. The composer edits props through a form generated from the schema.
- Components are reusable across pages, posts and product descriptions.

## Versioned schemas (risk flag 5)

Changing a component's props (renaming `title` to `heading`, say) crashes every old page that stored the old shape. To prevent that:
- Each stored block saves `{ type, version, props }`.
- When you change a schema, bump the version and write a **migration function** `vN → vN+1`. Blocks are upgraded when they're read (and optionally rewritten by a job).
- The renderer never trusts stored props. It validates them, and on failure it renders a safe fallback (nothing on the public site, a visible warning in the editor) instead of crashing the page.
- Never delete a component type that pages still use. Mark it deprecated, and the composer stops offering it.
- Test: store a v1 block, change the schema to v2 with a migration, and confirm the old page still renders.

## Page composer
- Pages are an ordered list of blocks. Add, reorder (dnd kit), duplicate, delete, and edit props in a side panel. There's a live preview at real breakpoints.
- **Drafts:** editing never touches the published version. Publish copies the draft into a new revision.
- **Scheduling:** `publish_at` and `expire_at`, run by the same job as products.
- **Preview links:** a signed, expiring URL for sharing a draft.
- Permissions: `content:edit` to edit drafts, `content:publish` to publish. Moderators may get edit without publish (an approval workflow add-on can formalise this).

## Revision history
- Every publish writes a `page_revision` (author, timestamp, full block snapshot). Restoring a revision creates a new draft from it; it never rewrites history.
- Show a simple diff (blocks added, removed or changed) between revisions.

## Menus, branding, global content
- **Menus:** header, footer and mobile menus with nested items, linking to pages, categories, products or URLs. Edited in admin.
- **Branding settings:** logo (light/dark), favicon, brand colours mapped to design tokens, font choice (from a small vetted list, self-hosted via `next/font`), light/dark mode, social links. Changing a brand colour updates the tokens, not individual components, and the save is blocked if a colour pair fails contrast. The full spec is in `brand-theme.md`.
- **Announcement bar, footer text, contact details:** global settings, not hard-coded.

## Posts (blog / news)
- Rich text with embedded components, categories and tags, author, featured image, SEO fields, scheduling, revisions. The same composer pattern can be reused.

## Redirects and 404 manager
- Changing a slug automatically creates a 301 redirect from the old path.
- Admins can add manual redirects. Redirect chains are collapsed, and loops are rejected.
- Log 404 hits (path, referrer, count) and suggest the closest existing page as a redirect target.
- Redirects are served from a cached lookup in middleware/proxy or `next.config` redirects for static ones. Keep it fast.

## Media library
- Uploads go directly to object storage with a signed upload URL. The server checks the MIME type by sniffing the file, plus extension and size limits (setting), and rejects SVG unless it's sanitised.
- On upload, a job generates responsive sizes (WebP/AVIF), a BlurHash or ThumbHash placeholder, and reads dimensions. Alt text is required before something can be used on a public page.
- Track where each media item is used, and warn before deleting something that's in use.
