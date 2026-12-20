# T-012: Inbox home, composer, and live send

- Source: docs/prd-mvp.md §4.1, §4.2.1, §4.2.3, §4.3, DOD-4, DOD-5
- Depends on: T-005, T-006, T-008, T-011
- Order: 12
- Security: required (authenticated live conversations, composer input, and task data shown in the UI)

## Goal
Make the signed-in home screen an Inbox of live task threads so the owner can pick Fast / Normal / Deep, send a new text message, and see the task appear with status.

## Acceptance criteria
1. After pairing, `/` shows the Inbox as home. There is no Model B chat and no A/B switcher. Live server conversations are the default data.
2. The Inbox lists live tasks grouped as Running, Done, and Failed. Colour is not the only state signal: each card also has a text label. Empty Inbox shows an empty state and the composer.
3. The Inbox composer accepts text only. System keyboard dictation is ordinary text input. Disabled attach and in-app voice icons may be shown with `aria-disabled="true"` and an accessible name that includes `Coming soon`; they do not request permissions or open pickers.
4. The composer includes a Fast / Normal / Deep selector. Default selection is Normal.
5. Sending `Need a packing list for Lisbon` with Normal selected shows a pending/running card within 100 ms, calls `POST /api/v1/messages` without `taskId`, and places the new task in Running.
6. The owner can open Settings from the Inbox. Settings still contains the T-008 recovery actions.
7. Playwright at 375, 390, and 412 CSS px shows the Inbox, composer, selector, and Send control with no horizontal overflow and 44×44 px targets.

## Non-goals / constraints
- Opening a thread and sending follow-ups is T-013.
- Outbox retry and draft restore are T-014 and T-015.
- Demo data is T-016; this task shows live data only.
- DL-1 (medium): after a new send the UI stays on the Inbox and shows the new card; the owner opens the thread by tapping it.
- DL-1 (high): grouping labels are `Running`, `Done`, and `Failed`.
- Placeholder icons are included because PRD §1.1 allows them for layout judgment.

## PRD references
- §4.1 Sending, Input, Visual style
- §4.2.1 Model A home and composer
- §4.2.3 Placeholder controls
- §4.3 Profiles, status
- DOD-4, DOD-5

## Verification
- Automated: UI tests for Inbox grouping, new send without `taskId`, Normal default, disabled placeholders, and layout at 375, 390, and 412.
- Manual (owner, for example on real devices): on a paired phone, send a real message from the Inbox and confirm a Running card appears. Final reply in the thread is T-013.

## Route
conductor

## Owner decisions
- Scope simplification: Build Inbox-only (Model A only) for MVP. Drop Model B (single continuous chat) and drop the A/B prototype navigation switcher to keep the MVP simpler. (owner, 2026-12-20)
- Q1: A — Model A (Inbox of task threads) is the only navigation model (no switcher, no Model B). (owner, 2026-12-20)
- Q3: A — Live conversations by default, plus a Settings toggle that loads local, marked, server-isolated demo Inbox data. (owner, 2026-12-20)
- Q4: A — Keep `POST /api/v1/messages` and add optional `taskId` (omitted starts a new task thread; provided appends a follow-up to that task thread; no Model B `general` continuous chat needed). (owner, 2026-12-20)
