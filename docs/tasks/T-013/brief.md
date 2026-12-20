# T-013: Task thread, follow-ups, status, and Back

- Source: docs/prd-mvp.md §4.1, §4.2.1, §4.3, DOD-4, DOD-5, DOD-6
- Depends on: T-012
- Order: 13
- Security: required (authenticated thread reads/writes and follow-up message text)

## Goal
Open a live task as a full-screen thread, show working status and the final reply, accept follow-up messages on that same task, and return to the Inbox with scroll restored.

## Acceptance criteria
1. Tapping an Inbox card opens that task's thread as a full-screen route. The thread shows the task messages, the current status, and the same composer, profile selector, and bubbles used on the Inbox.
2. While the worker is running, the thread shows a visible working status. When the poll returns the final reply, that reply appears in the thread. A failed task shows Failed and the short error message; the composer stays usable.
3. Sending `Add the charger` inside task `T` calls `POST /api/v1/messages` with `taskId` equal to `T` and appends the follow-up to that thread only.
4. If the stored effective profile was clamped, the thread shows a warning that names the effective model or thinking level.
5. Back from the thread returns to the Inbox, restores the Inbox scroll position, and does not leave the app. Android Back / back swipe does the same.
6. A message sent while another task is running appears as queued or running. There is no dedicated Retry or Cancel button; the owner can send `retry` as a normal message.
7. On Android, a short haptic may fire when a final reply appears in the open thread, behind Vibration API feature detection. iOS standalone haptics are not required.

## Non-goals / constraints
- No Model B inline chat, no token streaming, no tool-step lines, no Clarify widgets.
- Demo threads are T-016.
- DL-1 (high): status and final reply arrive by the T-011 polling path.
- DL-1 (medium): follow-up send uses the profile currently selected in the thread composer.

## PRD references
- §4.1 Back, Sending
- §4.2.1 Model A conversation and Back
- §4.3 Response delivery, Failures, Profiles
- DOD-4, DOD-5, DOD-6 Back returns to the list

## Verification
- Automated: UI tests for opening a thread, follow-up `taskId`, working status then final reply, failed state, clamp warning, and Back restoring Inbox scroll at 375, 390, and 412.
- Manual (owner, for example on real devices): send a real message, open the thread, wait for the final reply, send a follow-up, then use Back on both phones.

## Route
conductor

## Owner decisions
- Scope simplification: Build Inbox-only (Model A only) for MVP. Drop Model B (single continuous chat) and drop the A/B prototype navigation switcher to keep the MVP simpler. (owner, 2026-12-20)
- Q1: A — Model A (Inbox of task threads) is the only navigation model (no switcher, no Model B). (owner, 2026-12-20)
- Q4: A — Keep `POST /api/v1/messages` and add optional `taskId` (omitted starts a new task thread; provided appends a follow-up to that task thread; no Model B `general` continuous chat needed). (owner, 2026-12-20)
