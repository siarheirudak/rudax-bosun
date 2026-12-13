# PWA requirements (iOS and Android)

This is an English summary of the project’s engineering specification for a
Progressive Web App that, once installed on the iOS or Android home screen,
should feel as close as possible to a native mobile app: no leftover browser
chrome, no janky scrolling, no broken keyboard behavior, and no lost state.

Items are written so they can be checked on acceptance. Section numbering
follows the source specification. Project-specific additions are marked as
such.

**Goal:** a PWA that behaves and feels like a native app after “Add to Home
Screen”.

## 1. Install, manifest, and lifecycle

### Web App Manifest (`manifest.webmanifest`)

- Fill in `id`, `name`, `short_name`, `start_url`, `scope`,
  `display: "standalone"`, `theme_color`, and `background_color`.
- Ship 192×192 and 512×512 icons, plus a separate maskable set
  (`purpose: "maskable"`) so Android can crop them correctly. Keep essential
  artwork inside the center 80% safe zone.
- Include a `screenshots` array with `form_factor: "narrow"` and
  `"wide"` so Chrome on Android can show the richer install UI.

### Meta tags and iOS launch

- Provide an `apple-touch-icon` at 180×180 with no transparent background
  (iOS otherwise fills the background with black).
- Set `apple-mobile-web-app-capable` (and the standard
  `mobile-web-app-capable`), plus `apple-mobile-web-app-status-bar-style`
  (for example `black-translucent` when drawing into the safe area).
- Generate `apple-touch-startup-image` splash screens for current iPhone
  resolutions so a cold start does not flash a blank white screen.

### Install UX

- On Android, intercept `beforeinstallprompt` and show a custom install
  button or banner at a contextual moment (after the first useful action,
  not in the first second of a visit).
- On iOS, detect Safari that is not already in standalone mode and show a
  short visual hint with the steps: Share → Add to Home Screen.

### Service worker and safe updates

- Cache the App Shell (HTML, core JS/CSS bundles, fonts, UI icons) so the
  app can start instantly.
- Updates must be controlled: a new service worker must not force-reload the
  app while the user is filling in a form. Show a quiet prompt such as “A
  new version is available — Update”, or apply the update on the next launch
  or navigation.
- Handle `ChunkLoadError` (a stale client requesting a lazy chunk that a
  deploy has removed) with an automatic safe refresh, guarded against an
  infinite reload loop.

## 2. Mobile screen, notches, and keyboard

### Safe areas and the dynamic viewport

- Set `viewport-fit=cover` on the viewport meta tag.
- Fixed headers, bottom navigation, toasts, and modals must respect
  `env(safe-area-inset-top)`, `env(safe-area-inset-bottom)`,
  `env(safe-area-inset-left)`, and `env(safe-area-inset-right)`. The
  Dynamic Island, notch, and Home Indicator must not cover interactive UI.
- Do not use `100vh` for full-screen views or modals. Use `100dvh` with a
  correct fallback so content is not clipped by the dynamic browser chrome.

### On-screen keyboard (critical on iOS)

- Font size in every `input`, `textarea`, and `select` must be at least
  16px. Below that, iOS Safari zooms on focus and breaks the layout.
- Set `interactive-widget=resizes-content` in the viewport (Android) and
  react to `window.visualViewport` (iOS) so that, when the keyboard opens,
  the focused field and the lower action buttons (for example Send or Save)
  stay visible and the header does not slide off-screen.

### Native keyboards and autofill

- Give each field an appropriate `inputmode` (`numeric`, `decimal`,
  `email`, `tel`), `enterkeyhint` (`search`, `send`, `next`, `done`), and
  standard `autocomplete` values (including `one-time-code` for SMS codes).
  This is how the system keyboard, iCloud Keychain, and Google Password
  Manager work correctly.

## 3. Native feel, gestures, and navigation

### Touch targets and feedback

- Every interactive control needs a hit target of at least 44×44 px, even
  when the visible icon is smaller.
- Use `touch-action: manipulation` to remove click delay and accidental
  double-tap zoom.
- Disable the browser tap highlight (`-webkit-tap-highlight-color: transparent`)
  and provide a predictable visual response in the `:active` state.

### Turning off “website” behaviors

- Set `user-select: none` and `-webkit-touch-callout: none` on controls
  (buttons, menus, navigation, headings), but keep selection where the user
  needs to copy text (codes, details, messages, articles).
- Control rubber-banding with `overscroll-behavior-y: none` (or `contain` on
  scrollable regions) so the whole screen does not stretch and so the
  gesture does not fight the browser’s pull-to-refresh.

### Navigation and Back

- Opening a modal, bottom sheet, filter, or image viewer must be reflected
  in the History API. An Android system Back press or a back swipe must
  close the active sheet, not leave the app.
- Returning to a list screen (inbox, feed, catalog) must restore scroll
  position and already-loaded items.

### Motion (60 / 120 FPS)

- Animate only compositor properties (`transform`, `opacity`). Animating
  `top`, `left`, `height`, `width`, or `margin` is not allowed.
- Use the View Transitions API for screen changes, with a smooth fallback
  where the API is missing.
- Use skeleton UI with reserved block sizes instead of empty screens and
  layout-shifting spinners, so the page does not jump (CLS).

## 4. Performance, offline, and state

### Immediate response (local-first / stale-while-revalidate)

- Screens the user reopens must render immediately from a local cache
  (IndexedDB / Cache API), then refresh data in the background.
- Frequent actions (toggles, sends that can be queued, and similar)
  should use optimistic UI: the interface updates at once, then rolls back
  and notifies the user if the server fails.

### Restoring state after iOS unloads the app

- iOS aggressively evicts a PWA from memory after a few minutes in the
  background and relaunches it at `start_url`. Persist form drafts,
  filters, and the last open screen locally so the user does not lose work
  after switching away (for example to read an SMS or banking app).

### Offline and unstable networks

- Show a calm offline / connectivity indicator, put timeouts on network
  requests (no infinite spinners), and provide a meaningful offline screen
  instead of the browser’s default error page.
- Critical actions interrupted by a short network drop must be retryable
  without losing what the user typed.

### Virtualization and the main thread

- Virtualize long lists (more than about 50–100 cards).
- Move heavy work (complex parsing, image processing, cryptography, large
  local datasets) off the main thread into Web Workers, and WASM if needed,
  so gestures and scrolling stay responsive. (v1 of this app is not
  expected to need workers until a workload requires them.)

## 5. Platform limits and system integration

### Auth, OAuth, and payments in standalone mode

- Do not use popup windows (`window.open`) for OAuth or payment flows: in
  an iOS PWA they often open in an isolated context, drop cookies, and
  break the return into the app.
- Use a same-origin / same-scope redirect flow (OAuth 2.0 + PKCE), or
  Passkeys (WebAuthn) / one-time codes. Open external links with
  `target="_blank"` and `rel="noopener noreferrer"` without breaking in-app
  history.

  v1 of this project has no payments and is not expected to use OAuth
  popups. The rule still applies if those flows are added later. A
  same-origin token, magic-link, or QR sign-in is the planned v1 path.

### Storage

- Request `navigator.storage.persist()`, but design for iOS clearing local
  caches under memory pressure. Any data the user cannot afford to lose
  must be synchronized to the server and restorable after sign-in.

### Push notifications and permissions

- Request any permission (push, geolocation, camera, microphone) only
  inside an explicit user-gesture handler. On iOS, a request without a
  user gesture is rejected.
- If the product uses Web Push, then in ordinary (non-standalone) Safari
  on iOS explain that push is available only after the app is added to the
  Home Screen.

### Progressive enhancement

- Use native web APIs where they exist (Web Share, Vibration on Android,
  Badging for an icon count), always behind feature detection, so a missing
  API on iOS does not throw.

## 6. Acceptance criteria (definition of done)

The work is done only when the target metrics are met and the manual checks
have been run on physical devices.

| Metric / check | Target |
| --- | --- |
| LCP (largest contentful paint) | ≤ 2.0 s on a mobile 4G network; ≤ 0.8 s on a repeat launch from cache |
| INP (interaction to next paint) | ≤ 200 ms (aim for ≤ 100 ms) |
| CLS (cumulative layout shift) | ≤ 0.05 (no visible layout jumps) |
| Scroll and animations | Stable 60 FPS on a mid-range Android phone, without freezes |
| Airplane Mode | The app opens from its home-screen icon, shows the cached UI, and a clear offline status |
| Real-device verification | A required pass on a physical iPhone (PWA installed from the Home Screen, current iOS) and a physical Android phone (Chrome). Testing only in Chrome DevTools or an emulator is not enough |

### Required manual scenarios before release

- Install to the Home Screen on iOS and on Android. Check the icon, the
  name, and the absence of a white flash at launch.
- Fill in a form with the keyboard open, background the PWA for five
  minutes (switch to a messenger), and return: entered data is still there
  and the layout has not collapsed.
- Open a modal or bottom sheet and use the system Back button or gesture:
  the sheet closes; the app does not leave the foreground.
- Complete a full sign-in flow (and a payment flow, if one exists) strictly
  inside the installed iOS PWA, without being thrown into ordinary Safari.
- Launch the app in Airplane Mode, and separately turn the network off in
  the middle of filling in a form.
- **(Project addition)** From Settings, run Full reset, confirm, and land
  on a clean first-launch state. Also open the safe-mode reset route when
  the main UI is stuck and complete a reset from there.

## 7. Settings and recovery (project addition)

iOS in particular can leave a PWA stuck on a stale or broken cached
shell. The app must provide a way to recover without asking the user to
clear Safari data by hand.

### Settings → Full reset

A clearly labeled action in Settings must, after an explicit confirmation
that this cannot be undone on the device:

1. Unregister the service worker (or workers) for this origin.
2. Clear Cache Storage (and any other Cache API caches the app created).
3. Delete the app’s IndexedDB databases.
4. Clear other origin storage the app owns (`localStorage`,
   `sessionStorage`, and any other relevant keys).
5. Perform a clean reload so the next paint is a first-load, not a
   half-reset page still running old script.

The control must remain reachable (large enough target, not hidden behind
a broken sheet). After a successful reset the user may need to sign in
again; say so in the confirmation copy. Server-side data is not deleted.

### Safe-mode reset route

A dedicated URL (for example `/reset` or `/safe-mode`) must be able to
run the same reset even when the main App Shell is broken or a bad
service worker is serving a black screen. The route should not depend on
the main bundle. Document the URL in Settings and in operator docs so it
can be opened manually if the in-app button is unreachable.

## Open questions before implementation

The original specification asks that these three points be agreed before
build work starts:

1. Whether Web Push on iOS is in scope (and therefore whether the Home
   Screen install requirement is part of the push UX).
2. Exactly how sign-in (and payments, if any) will work — the usual source
   of hidden bugs in iOS standalone mode.
3. Which physical iPhone and Android devices, and which OS versions, will
   be used for acceptance testing.
