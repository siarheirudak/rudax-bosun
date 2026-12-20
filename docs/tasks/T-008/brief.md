# T-008: Settings recovery, Full reset, and /reset

- Source: docs/prd-mvp.md §4.1, §4.4, §6, DOD-9
- Depends on: T-005, T-007
- Order: 9
- Security: required (session revoke, origin wipe, static reset route, and operator kill switch)

## Goal
Give the owner four recovery layers so a stuck installed PWA can reload without losing the session, or fully reset, sign out, and return to pairing.

## Acceptance criteria
1. Settings is reachable from the signed-in shell. It contains `Reload app` and `Full reset`, documents the `/reset` URL, and keeps those controls at least 44×44 px.
2. `Reload app` updates the service worker, clears Cache Storage, reloads, and keeps the `sid` session. After reload the pairing screen is not shown.
3. `Full reset` asks for confirmation whose copy states that the device will be signed out. On confirm it calls `POST /api/v1/session/revoke` (best effort if offline), clears the cookie, unregisters service workers, clears caches, deletes IndexedDB and other origin storage, and reloads to the pairing screen. Server-side tasks and messages are not deleted.
4. Static `GET /reset` is not handled by the service worker, does not load the app shell, performs the same wipe and sign-out as Full reset, and then shows a done state that tells the user to open the app.
5. `index.html` contains an inline boot watchdog with no imports. If the app does not boot within 8 seconds, or crashes twice in a row, the page shows a failure message with a link to `/reset`.
6. An operator-only server kill switch, not shown in Settings, causes the next launch to take the recovery path. A normal user cannot toggle it from the PWA.

## Non-goals / constraints
- Demo Inbox toggle is T-016; this task only creates Settings and recovery.
- Reload app must not sign the device out (D25).
- DL-1 (high): confirmation copy includes that the device will be signed out; exact surrounding sentences may follow the quality bar.
- No device-management UI.

## PRD references
- §4.1 Recovery
- §4.4 Full reset, Reload app
- §6 `GET /reset`, Full reset sign-out
- DOD-9 Full reset and `/reset` wipe and sign out; Reload app keeps the session

## Verification
- Automated: tests for Reload app keeping the session; Full reset and `/reset` clearing origin storage and returning to pairing; `/reset` excluded from the service worker; boot-watchdog markup present in `index.html`.
- Manual (owner, for example on real devices): from the installed iPhone PWA, run Reload app and confirm the session remains; run Full reset and confirm the next screen is pairing. Open `/reset` with a stuck shell if needed.

## Route
conductor

## Owner decisions
- Scope simplification: Build Inbox-only (Model A only) for MVP. Drop Model B (single continuous chat) and drop the A/B prototype navigation switcher to keep the MVP simpler. (owner, 2026-12-20)
- Q3: A — Live conversations by default, plus a Settings toggle that loads local, marked, server-isolated demo Inbox data. (owner, 2026-12-20)
