# T-011: Messages API, task queue, snapshot, and status polling

- Source: docs/prd-mvp.md §4.3, §6, DOD-4, DOD-5
- Depends on: T-003, T-010
- Order: 11
- Security: required (authenticated writes, idempotency keys, task data, and untrusted message text)

## Goal
Accept a paired client's text send, create or continue an Inbox task thread, run it on the `general` worker, and let the client poll status and the final reply.

## Acceptance criteria
1. `POST /api/v1/messages` requires a valid session and header `Idempotency-Key` equal to body `clientMsgId` (UUIDv7). Body is `{clientMsgId, text, profile?, taskId?}`. Success is `202` with `{taskId}`.
2. Omitted `taskId` starts a new task thread. Provided `taskId` appends a follow-up to that existing thread and returns the same `taskId`. There is no `general` continuous-chat mode and no implicit default thread.
3. A retry with the same `Idempotency-Key` returns the same `202` and `taskId` and does not create a second task or a second follow-up.
4. Unknown `taskId` returns `404` `application/problem+json`. Empty `text` is rejected.
5. `profile` is `fast`, `normal`, or `deep`. The worker stores the effective profile from `get_state` on the task. `GET /api/v1/snapshot` returns the minimal MVP snapshot: tasks, messages, and profiles, plus `seq`.
6. The client learns completion by polling `GET /api/v1/snapshot` (or an equivalent authenticated task read added in this task). No token streaming and no `GET /api/v1/stream` in the MVP.
7. A follow-up turn still runs `new_session` → `set_model` → `set_thinking_level` → `get_state` → `prompt`, and the prompt includes that task's prior user and assistant messages so the thread continues.
8. A second send while a turn is running is accepted and queued FIFO. A failed turn stores `failed` and a short error message on the task. The user may send a later message.
9. Two paired devices reading the snapshot see the same server-side tasks and messages.

## Non-goals / constraints
- No Inbox UI (T-012), no SSE, no `message.delta`, no clarify/retry/cancel/archive endpoints.
- Demo fixtures never call this API (T-016).
- DL-1 (high): polling is the MVP delivery path; SSE stays deferred (PRD §6, R5).
- DL-1 (medium): a follow-up uses the `profile` on that send when present, otherwise the task's last requested profile; the stored effective profile is always the `get_state` read-back.
- DL-1 (high): `project` may be omitted; the router stub selects `general`.

## PRD references
- §4.3 Conversation semantics (Model A only after owner decision), Response delivery, Concurrency, Failures, Profiles
- §6 `GET /snapshot`, `POST /messages`, `GET /stream` deferred, polling used
- DOD-4 real text message and final reply
- DOD-5 effective profile stored server-side
- R2, R5

## Verification
- Automated: API tests for new task, follow-up `taskId`, idempotent retry, unknown `taskId`, auth rejection, FIFO queue, failed task error, snapshot shape, effective profile persistence, and prompt replay of prior thread messages.
- Manual (owner, for example on real devices): none until the Inbox UI lands; optional `curl` against the Mac gateway with a paired cookie.

## Route
conductor

## Owner decisions
- Scope simplification: Build Inbox-only (Model A only) for MVP. Drop Model B (single continuous chat) and drop the A/B prototype navigation switcher to keep the MVP simpler. (owner, 2026-12-20)
- Q1: A — Model A (Inbox of task threads) is the only navigation model (no switcher, no Model B). (owner, 2026-12-20)
- Q4: A — Keep `POST /api/v1/messages` and add optional `taskId` (omitted starts a new task thread; provided appends a follow-up to that task thread; no Model B `general` continuous chat needed). (owner, 2026-12-20)
