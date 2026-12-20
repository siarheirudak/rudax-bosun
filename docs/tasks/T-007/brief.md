# T-007: Offline shell, service worker updates, and chunk recovery

- Source: docs/prd-mvp.md §4.1, §6, DOD-8
- Depends on: T-004
- Order: 8
- Security: required (service worker caching, update flow, and offline handling of network requests)

## Goal
Cache the app shell so an Airplane Mode launch shows the UI and a clear offline status, and ship controlled service-worker updates that never reload while the composer is in use.

## Acceptance criteria
1. A service worker precaches the app shell (HTML, core JS/CSS, fonts, UI icons). Navigations to `/` can start from that cache.
2. The service worker never handles `/api/*` or `/reset*`. `/sw.js` is served `Cache-Control: no-cache` and registered with `updateViaCache: 'none'`. Hashed `/assets/*` are `max-age=31536000, immutable`.
3. An offline launch of the cached shell shows the cached UI and a calm offline indicator. Network requests used by the shell have timeouts; the UI does not show an infinite spinner.
4. When a new service worker is waiting, the UI shows the toast text `New version is available — Update`. The app does not reload while a composer field has focus or non-empty text.
5. A `ChunkLoadError` or `vite:preloadError` triggers one guarded reload. A second failure within the guard window shows the reset path instead of looping. Automatic reloads are capped at two in five minutes.
6. `GET /api/v1/meta` remains the version gate: if the client is older than `minClient`, the update screen is shown instead of continuing with protocol calls.

## Non-goals / constraints
- Full reset, `/reset`, and sign-out are T-008.
- Failed-send outbox behaviour is T-014.
- Do not use Background Sync.
- DL-1 (high): `vite-plugin-pwa` `injectManifest` with the project's own `sw.ts`, Workbox for precache and routing only.
- DL-1 (high): MVP status delivery does not require SSE; this task still keeps `/api/*` off the service worker.

## PRD references
- §4.1 Offline, Updates
- §6 client cache kept; `/stream` deferred unless chosen later
- DOD-8 Airplane Mode launch and cached UI
- DOD-10 budgets are measured in T-017; this task must not regress shell start

## Verification
- Automated: SW routing tests that `/api/v1/meta` and `/reset` are not intercepted; update-toast tests that a focused or non-empty composer blocks reload; guarded chunk-reload tests. Do not assert SW behaviour in Playwright WebKit.
- Manual (owner, for example on real devices): launch from the Home Screen icon in Airplane Mode on both phones; confirm cached UI and offline status. Deploy a new build and confirm the update toast does not reload while typing.

## Route
conductor

## Owner decisions
- Scope simplification: Build Inbox-only (Model A only) for MVP. Drop Model B (single continuous chat) and drop the A/B prototype navigation switcher to keep the MVP simpler. (owner, 2026-12-20)
