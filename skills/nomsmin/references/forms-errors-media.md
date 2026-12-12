# Forms, error handling, API contracts and media uploads

Read in Phase 1 (error boundaries and result contract), Phase 3 (admin forms and inline errors), Phase 4 (uploads and domain forms) and Phase 6 (media library). Every real full-stack site spends most of its code in forms, API responses, error states and file uploads — standardise them once so every screen behaves predictably.

## 1. One result contract for actions and APIs

Every server action and JSON API handler returns the same discriminated shape, so forms, toasts and tests never guess how errors look:

```ts
export type ActionResult<T> =
  | { ok: true; data: T }
  | {
      ok: false;
      code:
        | "UNAUTHENTICATED"
        | "FORBIDDEN"
        | "VALIDATION_ERROR"
        | "NOT_FOUND"
        | "CONFLICT"
        | "RATE_LIMITED"
        | "INTERNAL_ERROR";
      message: string;                     // plain language, safe to show the user
      fieldErrors?: Record<string, string[]>;
    };
```

- **HTTP status mapping** for Route Handlers (`app/api/**/route.ts`): `UNAUTHENTICATED` → `401`, `FORBIDDEN` → `403`, `VALIDATION_ERROR` → `400` or `422`, `NOT_FOUND` → `404`, `CONFLICT` → `409`, `RATE_LIMITED` → `429`, `INTERNAL_ERROR` → `500`.
- **Never leak internals:** log the real error + stack trace + `requestId` to Sentry / structured logs on the server, and return a calm plain message to the client.
- **Reject unknown fields:** use strict Zod schemas (`z.object(...).strict()` or explicit picked fields) on every mutation so mass-assignment (`role`, `price`, `tenantId`) fails cleanly.

## 2. Error boundaries and fallback screens

Build these in Phase 1 so no visitor ever sees a blank white screen or a framework stack trace:

- `src/app/global-error.tsx`: catches root-layout crashes, reports to error monitoring, and renders a branded "Something went wrong — Reload" screen.
- `src/app/(site)/error.tsx`, `src/app/(account)/error.tsx`, `src/app/admin/error.tsx`: scoped error boundaries with a Retry button (`reset()`) and a link back home/dashboard.
- `src/app/not-found.tsx` (and entity-level `not-found.tsx` for products/orders): branded 404 with search or back navigation; log 404 paths for the redirects manager (`content.md`).
- **Per-card boundaries:** dashboard stat/list widgets isolate their own failures so one slow or broken tile never blanks the whole admin dashboard (`ui-patterns.md`).

## 3. Form architecture

Every form (checkout, auth, product editor, settings, contact) follows the same rules:

1. **One Zod schema** in `src/modules/<domain>/schemas.ts` validates both client UX and the server action.
2. **Inline field errors** map `fieldErrors[name]` straight onto the matching input with `aria-invalid="true"` and `aria-describedby` pointing to the error text. A top form banner shows non-field errors (`CONFLICT`, `RATE_LIMITED`).
3. **Pending and idempotent submit:** disable the submit button while pending, show a subtle label ("Saving…"), and attach an idempotency key for money-moving or "create once" actions.
4. **Admin form ergonomics:** sticky save bar when dirty, warn on unsaved navigation, support `⌘S` / `Ctrl+S` to save, and show an undo toast on reversible deletes.
5. **Accessible defaults:** real `<label htmlFor>`, right `inputMode` (`numeric`, `decimal`, `tel`, `email`) and `autoComplete` attributes so phones show the right keyboard and autofill works.

## 4. End-to-end file upload and media pipeline

Never buffer large uploads through serverless functions or write files to the app server's local disk. Use the 4-step presigned flow:

1. **Request presigned URL** (server action / route): check auth + permission (e.g. `media:manage` or authenticated customer for avatars/attachments), validate declared MIME type and file size against allow-lists, generate a random storage key (`uploads/<area>/<uuid>`), write a `pending` media record, and return a short-lived (2–5 min) presigned `PUT` URL to R2/S3.
2. **Direct upload:** browser uploads straight to object storage with a progress indicator and abort support.
3. **Confirm upload** (server action): verify the object exists in storage, **sniff magic bytes** (first bytes of the file) to confirm real file type matches the allow-list (reject `.php` renamed `.jpg`, reject unsanitised SVG, reject oversize), mark the `media` row `ready`, and enqueue a background job to generate responsive WebP/AVIF sizes + BlurHash placeholder.
4. **Serve safely:** public media serves from a dedicated CDN/asset domain (`cdn.example.com`), never the app's session cookie origin; private files (invoices, digital downloads, IDs) stay in a private bucket served only via short-lived signed URLs after an ownership/permission check.
5. **Orphan cleanup:** a daily scheduled job deletes `pending` uploads older than 24 hours from storage and DB.
