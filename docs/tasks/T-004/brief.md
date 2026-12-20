# T-004: Installable PWA shell

- Source: docs/prd-mvp.md §1.2, §4.1, §4.2.4, DOD-1
- Depends on: T-001, T-002
- Order: 5
- Security: required (adds PWA/build dependencies and install assets served on the gateway origin)

## Goal
Make the PWA installable on the iPhone 13 mini and Galaxy A17 with the chosen Home Screen name, icons, splash, dark theme, and safe-area viewport, without a white launch flash.

## Acceptance criteria
1. The web app manifest includes `id`, `name` `rudax-bosun`, `short_name` `Bosun`, `start_url`, `scope`, `display: standalone`, `theme_color` and `background_color` `#14161a`, 192 and 512 icons, a maskable icon set, and `screenshots` with `form_factor` `narrow` and `wide`.
2. The document head includes `apple-touch-icon` 180×180 with no transparent background, `apple-mobile-web-app-capable`, `mobile-web-app-capable`, `apple-mobile-web-app-status-bar-style`, `apple-touch-startup-image` splash links, and `<meta name="color-scheme" content="dark">`.
3. Viewport is `viewport-fit=cover`. Full-screen views use `100dvh` with a fallback and do not use `100vh`. Header and composer placeholders respect `env(safe-area-inset-*)`.
4. Baseline dark tokens are applied: bg `#14161a`, panel `#1b1e24`, line `#2a2e37`, text `#e6e8ec`, muted `#8b93a1`, accent `#6ea8ff`.
5. On iOS Safari that is not standalone, the shell shows a short hint: Share → Add to Home Screen. On Android, `beforeinstallprompt` is intercepted and a custom install control appears at a contextual moment, not in the first second of a visit.
6. Playwright layout checks at 375, 390, and 412 CSS px show no horizontal overflow and keep the placeholder header and composer inside the safe-area padded viewport.

## Non-goals / constraints
- No pairing form, Inbox, service worker update toast, or Full reset in this task.
- Mockup files stay outside the repo; use tokens and layout reference only (design/README.md, PRD §4.2.4).
- DL-1 (high): `id` and `start_url` are `/`; `scope` is `/`.
- DL-1 (medium): Galaxy A17 layout tests use 412 CSS px until the owner verifies the real viewport (R3).
- No Model B screen and no A/B switcher.

## PRD references
- §1.2 DOD-1
- §2.2 Devices
- §4.1 Install, Viewport, Visual style
- §4.2.4 Design reference
- DOD-1 install, icon, name, no white flash

## Verification
- Automated: manifest and head-tag tests; Playwright layout at 375, 390, and 412 in WebKit and Chromium mobile.
- Manual (owner, for example on real devices): install on iPhone 13 mini and Galaxy A17; confirm icon, name `Bosun`, and no white flash. Verify A17 CSS width (R3).

## Route
conductor

## Owner decisions
- Scope simplification: Build Inbox-only (Model A only) for MVP. Drop Model B (single continuous chat) and drop the A/B prototype navigation switcher to keep the MVP simpler. (owner, 2026-12-20)
- Q1: A — Model A (Inbox of task threads) is the only navigation model (no switcher, no Model B). (owner, 2026-12-20)
- Q2: A — PWA `name`: `rudax-bosun`, `short_name`: `Bosun`. (owner, 2026-12-20)
