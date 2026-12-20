# T-005: In-app pairing screen

- Source: docs/prd-mvp.md §4.1, §4.4, DOD-2
- Depends on: T-003, T-004
- Order: 6
- Security: required (typed pairing code, session cookie, and unauthenticated first-load UI)

## Goal
Show a pairing screen on first load so the owner can type the one-time code inside the installed PWA and reach the signed-in shell without leaving to Safari.

## Acceptance criteria
1. An unpaired client that loads `/` shows a pairing screen with a code field and a device-name field. The code field uses `autocomplete="one-time-code"` and an input font size of at least 16px.
2. Submitting a valid code from T-003's pairing command calls `POST /api/v1/pair` and, on success, leaves the pairing screen for the signed-in shell. The `sid` cookie is not readable from JavaScript.
3. An invalid code shows an error on the same screen and keeps the typed device name. The user can retry without a Safari or popup flow.
4. There is no magic link, QR code, `window.open`, or "open in Safari" sign-in path.
5. After a successful pair, reload keeps the session and does not show the pairing screen.
6. Playwright at 375, 390, and 412 CSS px shows the pairing controls with hit targets at least 44×44 px and no horizontal overflow.

## Non-goals / constraints
- No Inbox conversation UI yet; the signed-in shell may be a placeholder that proves the session exists.
- No device list in Settings.
- Pairing must work inside the installed iOS PWA (DOD-2).
- DL-1 (high): English UI copy; the screen title may be "Pair this device".

## PRD references
- §4.1 Install / input constraints that affect the pairing fields
- §4.4 Pairing inside the installed app
- DOD-2 typed one-time code inside the installed iOS PWA

## Verification
- Automated: UI tests for unpaired first load, successful pair, invalid code, session persistence across reload, and viewport layout.
- Manual (owner, for example on real devices): install the PWA on the iPhone 13 mini, type a fresh pairing code inside the installed app, and confirm the app does not leave to Safari.

## Route
conductor

## Owner decisions
- Scope simplification: Build Inbox-only (Model A only) for MVP. Drop Model B (single continuous chat) and drop the A/B prototype navigation switcher to keep the MVP simpler. (owner, 2026-12-20)
- Q1: A — Model A (Inbox of task threads) is the only navigation model (no switcher, no Model B). (owner, 2026-12-20)
