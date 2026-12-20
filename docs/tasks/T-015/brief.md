# T-015: Restore last screen and draft after relaunch

- Source: docs/prd-mvp.md §4.1, DOD-7
- Depends on: T-013, T-014
- Order: 15
- Security: required (persists last route and drafts in origin storage)

## Goal
After the installed PWA is evicted and relaunched at `start_url`, return the owner to the same Inbox or thread screen with the composer draft intact.

## Acceptance criteria
1. The client persists the last open screen: Inbox, a specific live thread id, or Settings.
2. With draft `Lisbon packing` in the Inbox composer, a relaunch at `/` restores the Inbox and that draft.
3. With thread `T` open and draft `Add the charger` in the thread composer, a relaunch at `/` restores thread `T` and that draft.
4. Restored screens paint from local cache first, then refresh live snapshot data. Demo mode, once T-016 exists, is not required for this task's live-path tests.
5. There is no persisted navigation-model field, because Model A is the only model.
6. Playwright can simulate relaunch at `start_url` and assert the restored route and draft.

## Non-goals / constraints
- Does not implement iOS eviction itself; tests simulate relaunch at `start_url`.
- DL-1 (high): last screen and drafts live in origin storage that Full reset deletes.
- DL-1 (medium): Settings is restored if it was the last open screen.

## PRD references
- §4.1 State recovery
- DOD-7 typing, 5-minute background, draft and current screen kept
- Quality bar: iOS relaunch at `start_url`

## Verification
- Automated: tests that persist Inbox vs thread vs Settings and restore route plus draft after loading `start_url`.
- Manual (owner, for example on real devices): on the installed iPhone 13 mini, type in the composer, background the PWA for 5 minutes, return, and confirm the draft and current screen.

## Route
conductor

## Owner decisions
- Scope simplification: Build Inbox-only (Model A only) for MVP. Drop Model B (single continuous chat) and drop the A/B prototype navigation switcher to keep the MVP simpler. (owner, 2026-12-20)
- Q1: A — Model A (Inbox of task threads) is the only navigation model (no switcher, no Model B). (owner, 2026-12-20)
