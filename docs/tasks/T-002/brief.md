# T-002: Gateway origin, version gate, and event log

- Source: docs/prd-mvp.md §2.3, §4.3, §6
- Depends on: T-001
- Order: 2
- Security: required (introduces the same-origin HTTP gateway, SQLite persistence, and `/api/v1` surface)

## Goal
Stand up the Hono gateway so it serves the built PWA and `/api/v1` on one origin, exposes `GET /api/v1/meta`, and stores an append-only SQLite event log as the source of truth.

## Acceptance criteria
1. The gateway serves the built PWA and `/api/v1` on the same origin. The PWA calls relative `/api/v1/...` URLs only.
2. `GET /api/v1/meta` requires no auth and returns JSON `{buildId, protocol, minClient, serverTime}` with `protocol` equal to `1` for the MVP.
3. SQLite contains append-only `events(seq INTEGER PRIMARY KEY, ts, type, task_id, data JSON)`. A test appends two events and reads them back in `seq` order.
4. `/api/*` responses that must not be cached send `Cache-Control: no-store`. `index.html` is served with `Cache-Control: no-cache`.
5. Errors on `/api/v1` use RFC 9457 `application/problem+json`.
6. A documented local start command runs the gateway on the Mac so it can later be exposed as `https://<machine>.<tailnet>.ts.net` via Tailscale Serve. This task does not configure Tailscale itself.

## Non-goals / constraints
- No pairing, messages, Pi worker, or SSE stream in this task.
- Do not use Cloudflare quick tunnels.
- Production hosting stays open (D23).
- DL-1 (high): MVP hosting remains the owner's Mac plus Tailscale Serve; this task only makes the origin serveable.
- Inbox-only MVP: this gateway has no Model B conversation resource.

## PRD references
- §2.3 Dev hosting topology
- §4.3 Monorepo, Project
- §6 `GET /meta`, event log kept, hosting delta
- R4 Tailscale HTTPS for later device install

## Verification
- Automated: unit/integration tests for `/meta`, event-log append/read, same-origin static serving, and `no-store` on `/api/*`.
- Manual (owner, for example on real devices): start the gateway on the Mac; confirm the placeholder PWA loads from the local origin.

## Route
conductor

## Owner decisions
- Scope simplification: Build Inbox-only (Model A only) for MVP. Drop Model B (single continuous chat) and drop the A/B prototype navigation switcher to keep the MVP simpler. (owner, 2026-12-20)
- Q1: A — Model A (Inbox of task threads) is the only navigation model (no switcher, no Model B). (owner, 2026-12-20)
