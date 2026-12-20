# UX quality bar

This is the interaction and responsiveness bar for the rudax-bosun PWA, not a
tutorial. Meet these rules in any UI change, or stop and explain in the PR.
Detail is in
[pwa-requirements.md](../requirements/pwa-requirements.md),
[decisions.md](../decisions.md) (D4, D5, D18), and [plan.md](../plan.md).
Mockups are not in the repo yet ([design/README.md](../design/README.md)).
Recommended IA is Inbox-first: the task list is home; a task opens a thread.

## Performance budgets and acceptance metrics

Do not invent targets. Spec rows are acceptance gates; research rows are
CI / phase exits and are not all in the requirements table.

| Metric | Target | Source |
|---|---|---|
| LCP | ≤ 2.0 s on mobile 4G; ≤ 0.8 s on a repeat launch from cache | Requirements §6 |
| INP | ≤ 200 ms (aim for ≤ 100 ms) | Requirements §6 |
| Optimistic send | Message → running card ≤ 100 ms | Research, phase 2 exit |
| CLS | ≤ 0.05 | Requirements §6 |
| Scroll and animations | Stable 60 FPS on a mid-range Android phone, no freezes | Requirements §6 |
| Phase 4 swipe / INP | 60 fps swipe on the Android test phone; INP ≤ 100 ms p75 via RUM (tracked, not a CI gate) | Research, phase 4 |
| Lighthouse CI (mobile preset) | LCP ≤ 2.0 s (simulated 4G), CLS ≤ 0.05, TBT ≤ 150 ms (INP proxy), JS ≤ 60 KB gzip initial | Research CI budget |
| Airplane Mode | Opens from the home-screen icon; cached UI plus a clear offline status | Requirements §6 |
| Real devices | Pass on the physical phones in D18; DevTools or an emulator alone is not enough | Requirements §6, D18 |

## Interaction rules

- **Hit target:** at least 44×44 CSS px, even if the visible icon is smaller.
- **Immediate feedback:** `touch-action: manipulation`;
  `-webkit-tap-highlight-color: transparent`; a predictable `:active` state.
  Do not wait on the network to acknowledge a tap.
- **Optimistic UI:** send, archive, and similar actions update the UI at once.
  Persist an outbox or draft locally, then reconcile from the server event log
  (source of truth). On server failure, roll back and tell the user.
  Commands are idempotent so a retry cannot create a duplicate task.
- **Local-first reads:** reopened screens paint immediately from the IndexedDB
  (`idb`) cache and the Cache API, then refresh in the background. Local data
  is a cache the server can drop and resync.
- **Never block typing.** The composer stays editable during sends,
  reconnects, and updates. Persist drafts so backgrounding or an iOS eviction
  (relaunch at `start_url`) does not lose text.
- **Update toast:** when a new service worker is waiting, show a quiet
  "New version is available — Update" prompt. Never force-reload while the
  composer has focus or text. Auto-apply only on a cold start with no unsent
  draft and no open sheet.
- **Back and sheets:** opening a modal, bottom sheet, filter, or image viewer
  must push a History API entry. Android system Back or a back swipe closes
  the top sheet and must not leave the app. A thread is a full-screen route;
  Back or edge-swipe returns to the inbox and restores scroll position and
  already-loaded items.
- **Motion:** animate only `transform` and `opacity` — never `top`, `left`,
  `height`, `width`, or `margin`. View Transitions API for screen changes,
  with a fallback. Skeletons use reserved sizes (no layout-shifting
  spinners). The spec does not define reduced motion; still honor
  `prefers-reduced-motion: reduce` by skipping non-essential motion.
- **Haptics:** Inbox-first uses a short haptic when a report card appears in
  the open thread (no in-thread toast). Use the Vibration API only on Android,
  behind feature detection (requirements §5). Whether it fires in iOS
  standalone is **to verify on device**.
- **Selection and overscroll:** `user-select: none` and
  `-webkit-touch-callout: none` on controls, but keep selection on messages,
  codes, and other copyable text. `overscroll-behavior-y: none` (or `contain`
  on scroll regions) so rubber-banding does not fight pull-to-refresh.
- **Inbox gestures (recommended IA):** swipe-left on a done, failed, or
  waiting card reveals Archive; a full swipe archives with a 5 s Undo toast.
  Swipe-left on a running card is blocked (nudge plus explanation). In-app
  toasts sit above the composer for 6 s, dismiss with a swipe down, and merge
  if several arrive. Colour is never the only state signal (icon shape plus
  label).
- **Lists and network:** virtualize above 50–100 cards; keep heavy work off
  the main thread (workers only when needed). No infinite spinners.
  Interrupted critical actions must be retryable without losing typed input.
  Show a calm connectivity indicator and a meaningful offline screen.
- **Permissions** (push, camera, microphone) only inside a user-gesture
  handler; iOS rejects requests without one.

## Layout and viewport

- Set `viewport-fit=cover`. Fixed headers, bottom navigation, composer,
  toasts, and modals respect `env(safe-area-inset-*)`. Notch, Dynamic Island,
  and Home Indicator must not cover interactive UI. Put
  `env(safe-area-inset-bottom)` under the composer.
- Do not use `100vh` for full-screen views or modals. Use `100dvh` with a fallback.
- Every `input`, `textarea`, and `select` is at least **16px** (smaller text
  makes iOS Safari zoom on focus). Give fields the right `inputmode`,
  `enterkeyhint`, and `autocomplete` values.
- Keyboard: set `interactive-widget=resizes-content` (Android) and follow
  `window.visualViewport` (iOS) so the focused field and lower actions (Send,
  Save) stay visible and the header does not slide away. Use the defensive
  keyboard layer in the pitfalls table.
- Declare `<meta name="color-scheme" content="dark">` in the HTML head (the
  theme is dark) so Safari Adaptive Dark Mode does not recolor the UI.
- Layout must be fluid. Do not assume a single width (foldable Safari already
  ranges well beyond 390 px).

### Test widths

| Width (CSS px) | Role | Notes |
|---|---|---|
| **375 × 812** | iPhone 13 mini ([D18](../decisions.md)) | Required automated viewport and real-device gate (iOS 27.x). |
| **390** | Design-mockup width (390×844) | Keep it, but D18 forbids testing *only* at 390. |
| **Galaxy A17** | D18 Android gate (Android 16, Chrome) | Third-party CSS-viewport tables list **412 × 892** (panel 1080 × 2340, ~2.625 DPR). Chrome vs installed height will differ. **To verify on device** before locking the Playwright profile; until then use 412 CSS px in layout tests. |

## Known platform pitfalls

| Issue | Platform | Fix | How to test |
|---|---|---|---|
| After keyboard close, viewport stays ~50 px short; composer floats (WebKit 329518, open on iOS 27.2 / 26.6.2) | iOS | Defensive keyboard layer: `visualViewport` listener, pin composer to the visible bottom, reset on blur | iPhone 13 mini: keyboard ×10; no stuck gap, Send tappable |
| `EventSource` can look `OPEN` while dead after suspend (WebKit 282526 / 295154, resolved; pattern still stands). A new `EventSource` omits `Last-Event-ID` | iOS | Do not use `EventSource`. Read SSE from `fetch('/api/v1/stream?after=<seq>')`, parse the body, heartbeat every 15 s, abort and reconnect after **40 s** of silence, also on `visibilitychange` → visible, `pageshow`, and `online` | Background the installed PWA a few minutes; missed events replay. Stall the stream (no bytes); watchdog reconnects |
| Stale cached shell after a deploy (D5) | iOS, also Android | `index.html` and `sw.js` `Cache-Control: no-cache`; SW `updateViaCache: 'none'`; hashed assets `immutable`; SW never handles `/api/*` or `/reset*`; version-gate via `/api/v1/meta`; four-layer reset below | New deploy: update toast, no reload while typing. A broken bundle reaches `/reset` via the boot watchdog |
| Safari cookies are copied into the installed PWA only once, at install. `localStorage` and IndexedDB are not copied. A login link opens Safari, not the app | iOS | Pair inside the installed app with a typed code. No magic links, QR codes, or `window.open` popups for auth | Pair only from the installed app; a pre-install Safari session is not assumed after Add to Home Screen |
| iOS evicts the PWA after a few minutes in the background and relaunches at `start_url` | iOS | Persist drafts, filters, and the last open screen; resume the event stream from `?after=<seq>` | Type in the composer, switch away 5 min, return: text and layout intact, missed events applied |
| `100vh` clipped by dynamic chrome | iOS and Android | `100dvh` plus safe-area insets; no full-screen `100vh` modals | Rotate and toggle the keyboard: no clip or double padding |
| Input font-size under 16px triggers focus zoom | iOS | Minimum 16px on `input`, `textarea`, and `select` | Focus the composer and Settings fields; layout must not zoom |
| `ChunkLoadError` / `vite:preloadError` after a deploy removes a lazy chunk | Both | Few chunks (lazy only Settings and diagnostics); precache every chunk; keep recent `/assets/*`; one guarded reload, then the reset panel | Old shell vs a new deploy; no reload loop |
| Permission prompts without a user gesture are rejected | iOS | Request only in a gesture handler | Trigger from a control, not on page load |
| OAuth or payment popups (`window.open`) break standalone return | iOS | Same-origin redirect (or later Passkeys / one-time codes). v1 has no payments or OAuth popups | If added, complete it inside the installed PWA |

## Recovery UX

Four layers ([D5](../decisions.md); UX only — wipe steps in
[requirements §7](../requirements/pwa-requirements.md)). The installed iOS app
has its own storage and no URL bar, so recovery must work from inside the app.

1. **In-app, Settings** (always reachable, large enough target, not trapped
   behind a broken sheet):
   - **Reload app** — update the service worker, clear Cache Storage, reload.
     Keeps the session.
   - **Full reset** — after explicit confirmation that this cannot be undone
     on the device: unregister service workers, clear caches, delete this
     origin's IndexedDB and other origin storage, then a clean first-load
     paint. Full reset signs the device out; confirmation copy must say the
     device will be signed out. Server-side data is not deleted.
2. **`/reset`** — static, not handled by the service worker, no App Shell.
   Document the URL in Settings. Same wipe and sign-out as Full reset, then
   "Done, open app".
3. **Boot watchdog** — inline in `index.html` (no imports). If the app does
   not boot within 8 s, or crashes twice in a row, show "The app failed to
   start. Retry / Reset app" linking to `/reset`.
4. **Server kill switch** — operator-only, for a broken release. Not a
   Settings control. Takes effect on the next launch.

Full reset signs the device out ([D25](../decisions.md)). Reload app keeps
the session. `/reset` performs the same wipe and sign-out. Confirmation copy
must say the device will be signed out ([prd-mvp.md](../prd-mvp.md) §4.4).

Automatic reloads go through one guarded helper (cap: two in five minutes,
then the reset panel). Never `skipWaiting()` automatically on a normal
release. Handle `ChunkLoadError` with that same guarded refresh, not a loop.

## Definition of done for any UI change

- [ ] Requirements §6 budgets met; Lighthouse CI budgets pass in CI when that
      pipeline exists.
- [ ] Layout and interaction tested at **375**, **390**, and the **A17 width**
      (412 until verified) in Playwright **WebKit** and **Chromium** mobile.
      Do not assert SW behaviour in WebKit (APIs are Chromium-only; Linux
      WebKit drops `isMobile` / `hasTouch`).
- [ ] Manual check on the real iPhone 13 mini (installed PWA) and Galaxy A17
      (Chrome / installed PWA) for the current phase. Phase 1 includes the
      requirements manual scenarios: install, keyboard plus five-minute
      background, sheet Back, sign-in inside the installed iOS PWA, Airplane
      Mode and mid-form network loss, Full reset and `/reset`.
- [ ] Keyboard open/close ×10 on the iPhone with no stuck gap (WebKit 329518).
- [ ] Tap targets ≥ 44 px; no horizontal overflow; safe-area insets present;
      inputs ≥ 16 px.
- [ ] Accessibility: state is not colour-only; controls are labelled;
      Chromium `axe` checks pass when that pipeline exists;
      `prefers-reduced-motion` is honored.
- [ ] Optimistic paths have a rollback or reconcile case; drafts survive
      reload and a background/return.
- [ ] An update toast never reloads while the user is typing.
- [ ] Tests covering the new behaviour ship in the same change
      ([AGENTS.md](../../AGENTS.md)).
