# T-014: Optimistic send, outbox, and composer drafts

- Source: docs/prd-mvp.md §4.1, §6, DOD-7, DOD-8
- Depends on: T-012
- Order: 14
- Security: required (IndexedDB drafts and outbox, retry of authenticated sends, untrusted composer text)

## Goal
Keep typed text and in-flight sends on the device so a failed or interrupted HTTP send never loses the message, and a reload still restores the composer draft.

## Acceptance criteria
1. IndexedDB via `idb` stores at least `drafts` and `outbox`, plus cache stores needed to paint Inbox/thread data. A schema bump drops local cache and resyncs from the server.
2. The Inbox composer draft `Lisbon packing` survives a reload. The thread composer draft for an open task survives a reload of that thread route.
3. Send is optimistic: the pending bubble or card is visible within 100 ms, before the HTTP response.
4. If `POST /api/v1/messages` fails or times out, the typed text remains available and the outbox keeps the send. The owner can tap Send again. The client may also retry from the outbox on `online`, `visibilitychange`, and backoff. There is no Background Sync.
5. A retry uses the same `clientMsgId` / `Idempotency-Key` and does not create a duplicate task.
6. The composer stays editable during send, retry, and reconnect.
7. Turning the network off after typing `Lisbon packing` and before a successful send does not clear that text.

## Non-goals / constraints
- Last-open-screen restore after iOS eviction is T-015.
- Demo mode must not enqueue live outbox sends (T-016).
- DL-1 (high): architecture outbox rules apply; idempotent retry is mandatory.
- No dedicated agent-error Retry button.

## PRD references
- §4.1 Sending, State recovery, Offline
- §6 client cache kept; drafts required; outbox at least for failed sends
- DOD-7 draft kept (reload path; eviction path completed in T-015)
- DOD-8 send interrupted by network loss does not lose typed text

## Verification
- Automated: tests for draft reload, optimistic pending state, failed send keeping text, outbox retry with the same `clientMsgId`, and composer remaining editable.
- Manual (owner, for example on real devices): type a message, disable the network, send, confirm the text remains, restore the network, and send again.

## Route
conductor

## Owner decisions
- Scope simplification: Build Inbox-only (Model A only) for MVP. Drop Model B (single continuous chat) and drop the A/B prototype navigation switcher to keep the MVP simpler. (owner, 2026-12-20)
- Q1: A — Model A (Inbox of task threads) is the only navigation model (no switcher, no Model B). (owner, 2026-12-20)
