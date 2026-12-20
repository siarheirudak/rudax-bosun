# T-010: Pi RPC adapter, fake Pi, and general worker

- Source: docs/prd-mvp.md §4.3, §6
- Depends on: T-002, T-009
- Order: 10
- Security: required (local agent process, provider-backed worker, and fixture isolation)

## Goal
Run one long-lived `general` Pi worker behind a typed RPC adapter and a fake Pi, executing the mandatory session sequence and storing the effective model and thinking level.

## Acceptance criteria
1. `packages/pi-rpc` pins Pi 1.8.0, exposes a typed adapter, and ships a fake Pi that replays fixtures recorded from that version. The PWA package does not import `packages/pi-rpc`.
2. The gateway starts one long-lived worker for project `general` with its own `--agent-dir` and a minimal `AGENTS.md`. The router stub always selects `general`.
3. For every turn the worker awaits, in order: `new_session`, `set_model`, `set_thinking_level`, `get_state`, then `prompt`. It reads Pi stdout by splitting on LF only.
4. After `get_state`, the worker stores the effective model and thinking level. If Pi clamped the requested level, the stored effective values are the clamped ones.
5. The agent is plain LLM chat: no web search, no file tools, no MCP, no browser.
6. If the Pi process exits unexpectedly, the worker restarts Pi and marks the running task `failed`.
7. One `general` worker processes turns one at a time.

## Non-goals / constraints
- HTTP `POST /messages` and the Inbox UI are later tasks.
- DL-1 (high): follow-up turns still run `new_session`; conversation continuity is supplied by replaying that task's prior messages into the prompt (resolved in T-011). This keeps architecture invariant 5.
- DL-1 (high): CI uses fake Pi; a real Pi 1.8.0 process is an owner/manual check.
- No second project and no real intent router.

## PRD references
- §4.3 Project, Agent, Worker sequence, Concurrency, Failures
- §6 monorepo `packages/pi-rpc`
- ADR 0002 single default project `general`
- R2 follow-ups vs `new_session`

## Verification
- Automated: fake-Pi tests that assert the awaited RPC order, stored effective profile, clamp read-back, LF-only stdout split, crash-to-failed, and single-flight processing.
- Manual (owner, for example on real devices): start the gateway with Pi 1.8.0 installed and confirm the `general` worker stays up. End-to-end phone chat is T-012.

## Route
conductor

## Owner decisions
- Scope simplification: Build Inbox-only (Model A only) for MVP. Drop Model B (single continuous chat) and drop the A/B prototype navigation switcher to keep the MVP simpler. (owner, 2026-12-20)
- Q1: A — Model A (Inbox of task threads) is the only navigation model (no switcher, no Model B). (owner, 2026-12-20)
- Q4: A — Keep `POST /api/v1/messages` and add optional `taskId` (omitted starts a new task thread; provided appends a follow-up to that task thread; no Model B `general` continuous chat needed). (owner, 2026-12-20)
