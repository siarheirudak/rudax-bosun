# T-017: Motion, skeletons, and performance budgets

- Source: docs/prd-mvp.md §1.2, §4.1, DOD-6, DOD-10, DOD-11
- Depends on: T-007, T-013
- Order: 17
- Security: required (adds Lighthouse CI and performance-test dependencies)

## Goal
Bring Inbox and thread screen changes, loading placeholders, and measured budgets up to the quality bar so the owner can judge native-like smoothness on the phones.

## Acceptance criteria
1. Screen changes between Inbox, thread, and Settings use the View Transitions API, with a smooth fallback when the API is missing. Animations use only `transform` and `opacity`.
2. `prefers-reduced-motion: reduce` skips non-essential motion, including the screen-change transition.
3. Inbox and thread loading states use skeletons with reserved sizes. Layout does not jump when live data replaces a skeleton. CLS stays ≤ 0.05 in the measured flows.
4. Lighthouse CI mobile runs against the built PWA and asserts LCP ≤ 2.0 s, CLS ≤ 0.05, TBT ≤ 150 ms, and initial JS ≤ 60 KB gzip.
5. Playwright layout and interaction checks for Inbox and thread still pass at 375, 390, and 412 CSS px in WebKit and Chromium mobile.
6. CI on the PR runs kit-gate, unit tests, typecheck, lint, Playwright, and the Lighthouse budget job.

## Non-goals / constraints
- No archive swipe, Undo toast, or Phase 4 gesture work.
- 60 FPS on the Galaxy A17 and the real-device native-feel pass are owner checks, not CI-only.
- DL-1 (high): quality-bar budget numbers are the acceptance gates; this task does not invent new targets.
- DL-1 (medium): LCP ≤ 0.8 s on a repeat cache launch is an owner/manual check if CI cannot model Home Screen cache launch.

## PRD references
- §4.1 Motion
- §1.2 DOD-6, DOD-10, DOD-11
- docs/ux/quality-bar.md performance budgets

## Verification
- Automated: Lighthouse CI budget job; reduced-motion and skeleton CLS tests; Playwright at 375, 390, and 412.
- Manual (owner, for example on real devices): on both phones, open Inbox → thread → Back and confirm transitions stay smooth; on the Galaxy A17, confirm scroll stays near 60 FPS. Repeat launch from cache should feel immediate.

## Route
conductor

## Owner decisions
- Scope simplification: Build Inbox-only (Model A only) for MVP. Drop Model B (single continuous chat) and drop the A/B prototype navigation switcher to keep the MVP simpler. (owner, 2026-12-20)
- Q1: A — Model A (Inbox of task threads) is the only navigation model (no switcher, no Model B). (owner, 2026-12-20)
