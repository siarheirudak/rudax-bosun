# T-006: Keyboard, touch, and sheet Back baseline

- Source: docs/prd-mvp.md §4.1, DOD-6
- Depends on: T-004
- Order: 7
- Security: skip (layout, keyboard, and History API behaviour only; no auth, network, stored personal data, or new dependencies)

## Goal
Make the shell usable with the phone keyboard and system Back: inputs stay at 16px, the composer stays visible, taps respond immediately, and Back closes a sheet without leaving the app.

## Acceptance criteria
1. Every `input`, `textarea`, and `select` has font size at least 16px. Focusing the placeholder composer on a 375 px layout does not change the visual viewport scale.
2. The viewport includes `interactive-widget=resizes-content`. On iOS, `visualViewport` handling plus the defensive keyboard layer keeps the composer and its primary action visible while the keyboard is open.
3. Interactive controls have hit targets of at least 44×44 CSS px, `touch-action: manipulation`, no tap highlight, and a visible `:active` state.
4. Opening a placeholder sheet or Settings-like panel pushes a History API entry. A simulated Android Back / `popstate` closes that top sheet and leaves the app on the same origin screen.
5. Motion, if any, uses only `transform` and `opacity`. `prefers-reduced-motion: reduce` skips non-essential motion.
6. Playwright at 375, 390, and 412 CSS px covers the sheet Back case and the 16px input rule.

## Non-goals / constraints
- No Inbox thread route yet; thread Back and scroll restore are T-013.
- No real message send.
- DL-1 (high): the defensive keyboard layer follows the quality-bar WebKit 329518 notes.
- No Model B chat screen.

## PRD references
- §4.1 Keyboard, Motion, Touch, Back
- DOD-6 native-feel checks, including keyboard open/close and Back

## Verification
- Automated: Playwright checks for 16px inputs, 44 px targets, sheet History/Back, and reduced-motion at 375, 390, and 412.
- Manual (owner, for example on real devices): on the iPhone 13 mini, open and close the keyboard 10 times; confirm no stuck gap and the primary action stays tappable. On the Galaxy A17, confirm Back closes the sheet and does not leave the app.

## Route
conductor

## Owner decisions
- Scope simplification: Build Inbox-only (Model A only) for MVP. Drop Model B (single continuous chat) and drop the A/B prototype navigation switcher to keep the MVP simpler. (owner, 2026-12-20)
- Q1: A — Model A (Inbox of task threads) is the only navigation model (no switcher, no Model B). (owner, 2026-12-20)
