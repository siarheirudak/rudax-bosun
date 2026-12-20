# Architecture

This is the shared system model for rudax-bosun. Cloud agents follow it; do
not invent a parallel stack, protocol, or Pi sequence. UX, interaction, and
reset *behaviour* are in [ux/quality-bar.md](ux/quality-bar.md) — do not
duplicate them here. Recorded choices: [decisions.md](decisions.md) (D2, D3,
D5, D18, D19) and [ADR 0002](adr/0002-single-default-project-general.md).
Phase order and open questions: [plan.md](plan.md). Product and recovery
detail: [requirements/pwa-requirements.md](requirements/pwa-requirements.md).
Git push and PR rules: [AGENTS.md](../AGENTS.md) (D19).

Status: foundation phase; no application code yet. This document records the
research-recommended design as the starting contract.

## Context

The installed PWA and the gateway are **same origin**. The PWA never talks to
Pi directly. The gateway maps Pi RPC events to domain events in
`packages/protocol`.

```mermaid
flowchart LR
  pwa["Installed PWA"] -->|"same origin /api/v1"| gw["Gateway\nHono + SQLite"]
  gw --> log["Event log\nsource of truth"]
  gw --> stub["Router stub"]
  stub -->|"v1: always general"| pi["Pi worker\nper project"]
```

v1 has exactly one project, `general`, and a router stub that always selects
it ([D2](decisions.md), ADR 0002). The queue, event stream, and worker
contract are the production shape, not a demo. When a second project is
added, the stub is replaced by an intent classifier; the rest of the system
should not need a redesign. `general` is for questions that do not belong in
a more specific project, and in v1 it has no browser, MCP, or access to
other project trees.

One long-lived `pi --mode rpc` process per project (`--agent-dir`, project
`cwd`). Tasks share that process via `new_session`. The PWA is tested on the
devices in [D18](decisions.md); viewport and UX rules stay in the quality
bar.

## Monorepo and stack

```
apps/pwa/          Vite app, sw.ts, public/reset.html
apps/gateway/      Hono, SSE, SQLite, queue, workers, pairing CLI
packages/protocol/ schemas, types, shared reducer, protocolVersion
packages/pi-rpc/   typed Pi RPC adapter, fake Pi, recorded fixtures
```

pnpm workspaces, Node 24 LTS for the gateway (pin `packageManager` and
`.nvmrc`). npm versions below were recorded on 2026-12-06. **Pin exact
versions in the lockfile; verify at setup.**

| Area | Choice | Snapshot to verify at setup |
|---|---|---|
| Runtime | Node 24 LTS, pnpm workspaces | Node 24, pnpm 12.26 |
| PWA | Vite, TypeScript (`tsc --noEmit`), Preact + `@preact/signals` | Vite 8.4, TypeScript 7.0.2, Preact 11.3.0, signals 2.11.4 |
| Service worker | `vite-plugin-pwa` `injectManifest` with our own `sw.ts`. Workbox for precache and routing only | vite-plugin-pwa 2.0, Workbox 7.4.1 |
| Local cache | `idb` (not Dexie). Stores: `meta`, `tasks`, `events`, `outbox`, `drafts`. Schema bump: drop and resync | idb 8.0.4 |
| Gateway | Hono on Node, SQLite event log and queue, one Pi worker per project | Hono 4.13. SQLite driver: `node:sqlite` or `better-sqlite3` 13 — decide in an ADR; `node:sqlite` stability on Node 24 is **to verify** |
| Protocol | Shared schemas and `apply(state, event)` in `packages/protocol` | valibot 1.6 or zod 4.6 — pick one at setup (valibot preferred in research as smaller) |
| Pi | Pin exactly; fake Pi in `packages/pi-rpc` replays fixtures recorded from that version. Re-record on upgrade | **Pi 1.8.0** |
| Quality | Biome (lint + format) + `tsc`; Vitest; Playwright; Lighthouse CI for **performance budgets only** (Lighthouse 12 removed the PWA category; installability via CDP in Chromium e2e); release-please | Biome 2.6, Vitest 5.1, Playwright 1.65, Lighthouse CI 0.16, release-please 17 |

No CSS framework. Own tiny client router (History API). The PWA must not
import the Pi adapter.

## Protocol

Commands are REST under `/api/v1` with idempotency keys. Events are SSE from
`GET /api/v1/stream?after=<seq>`, **read with `fetch`** (not `EventSource`),
with a server comment heartbeat every 15 s and a client watchdog that aborts
and reconnects after **40 s** of silence. Also reconnect on
`visibilitychange` → visible, `pageshow`, and `online`. Jittered backoff
0.5–15 s.

The SQLite event log is the **source of truth**: append-only
`events(seq INTEGER PRIMARY KEY, ts, type, task_id, data JSON)`. Task and
message tables are projections updated in the same transaction. The client
stores `cursor` plus projections in IndexedDB, paints from cache, then opens
the stream at `after=cursor` and applies events with the shared reducer
`apply(state, event)` from `packages/protocol` (skip `seq ≤ cursor`). If
`after` is older than the retained log, the server sends `event: resync` and
the client loads `GET /api/v1/snapshot`.

`GET /api/v1/meta` returns `{buildId, protocol, minClient, serverTime}` (no
auth). If the client is older than `minClient`, show the update screen
instead of making protocol errors. Additive changes only within v1; breaking
changes bump `protocol` and `minClient`. Errors: RFC 9457
`application/problem+json`.

| Method | Path | Role |
|---|---|---|
| GET | `/meta` | Version gate |
| POST | `/pair` | `{code, deviceName}` → Set-Cookie `sid` |
| POST | `/session/revoke` | Sign out this device |
| GET | `/snapshot` | `{seq, tasks[], projects[], profiles[]}` |
| GET | `/stream?after=<seq>` | SSE; `id:` = global `seq` |
| GET | `/tasks/:id/events` | Thread backfill |
| POST | `/messages` | `Idempotency-Key`; `{clientMsgId, text, profile?, project?}` → 202 `{taskId}` |
| POST | `/tasks/:id/{archive,unarchive,retry,cancel,clarify}` | Idempotent commands |
| POST | `/rum` | Web-vitals beacons |
| GET | `/reset` (outside `/api`) | Static reset page |

SSE events include `task.created{clientMsgId}`, `task.routed`,
`task.status`, `message.appended`, `message.delta` (**ephemeral**: no `seq`,
not stored), `tool.started`, `tool.ended`, `task.report`, `task.archived`,
`task.unarchived`, and `resync`. Stream headers: `text/event-stream;
charset=utf-8`, `Cache-Control: no-store`, `X-Accel-Buffering: no`; flush
per event.

Writes use a client UUIDv7 `clientMsgId` as `Idempotency-Key`. A retry of
`POST /messages` returns the same 202 and `taskId`. The optimistic card is
matched on `task.created{clientMsgId}`. The outbox lives in IndexedDB;
retry on `online`, `visibilitychange`, and backoff. No Background Sync
(unsupported on iOS).

## Task lifecycle

Each task carries a reasoning profile **Fast / Normal / Deep** ([D3](decisions.md)).
The models direction is settled ([D24](decisions.md), [prd-mvp.md](prd-mvp.md) §4.3):
use the official Grok / Cursor API or SDK; Grok 4.7 or 4.8 with medium
reasoning is the default candidate; OpenRouter is deferred as
secondary/fallback. Exact provider wiring, model IDs and the Fast / Normal /
Deep mapping are verified against current official docs and terms of service
before any model ID is committed. Until that verification, do not hard-code
provider model IDs.

The PWA never sees Pi events. For every task the worker must run this
sequence, **awaiting each RPC response by `id`** (commands are asynchronous
and can be applied out of order):

```mermaid
sequenceDiagram
  participant PWA
  participant GW as Gateway
  participant Pi as Pi 1.8.0
  PWA->>GW: POST /messages
  GW-->>PWA: 202 taskId
  GW->>Pi: new_session
  GW->>Pi: set_model (await)
  GW->>Pi: set_thinking_level (await)
  GW->>Pi: get_state (read back)
  GW->>Pi: prompt
  Pi-->>GW: Pi events
  GW-->>PWA: domain SSE events
```

1. `new_session` — resets the model to the process startup default. Mandatory
   at the start of every task.
2. `set_model` — await the response.
3. `set_thinking_level` — await the response. Unsupported levels are
   **silently clamped** (`success:true` while the effective level is lower).
4. `get_state` — **mandatory read-back**. Store the *effective* model and
   level on the task; warn in the thread if they were clamped.
5. `prompt`, then consume events until `agent_settled`.

Pin **Pi 1.8.0**. On unexpected process exit, the worker restarts Pi and
marks the running task `failed` (retryable). Read Pi stdout by splitting on
LF only; do not use Node `readline` (it breaks on U+2028). Isolation of
project trees is not a security boundary; containers are later work.

## Caching, service worker, and reset

| Resource | HTTP cache | Service worker |
|---|---|---|
| `/`, `/index.html` | `no-cache` | Precached shell (cache-first navigations). Update check on every launch |
| `/sw.js` | `no-cache` plus `updateViaCache: 'none'` | n/a |
| `/assets/*` (hashed) | `max-age=31536000, immutable` | Precached; keep recent builds on the server |
| Manifest and icons | `no-cache` / 1 day | Precached |
| `/api/*`, `/reset*` | `no-store` | **Never handled** (navigation denylist and, where supported, `addRoutes` network) |

Four layers ([D5](decisions.md)); UX and copy in the
[quality bar](ux/quality-bar.md) and
[requirements §7](requirements/pwa-requirements.md):

1. **In-app:** Reload app (soft: update SW, clear Cache Storage, reload, keep
   the session) and Full reset (wipe origin storage, sign the device out,
   clean first load).
2. **`/reset`:** static page, not handled by the SW, no App Shell. Same wipe
   and sign-out as Full reset.
3. **Boot watchdog:** inline in `index.html`; if boot fails, link to `/reset`.
4. **Server kill switch:** operator-only, takes effect on the next launch.

Full reset signs the device out ([D25](decisions.md)). Reload app keeps the
session. `/reset` performs the same wipe and sign-out.

## Auth

Pairing happens **inside the installed app**, with a typed code. Login links
and QR codes open Safari, not the app, and iOS copies cookies into the PWA
only once, at install. `EventSource` cannot send an Authorization header;
the session is a cookie so `fetch` SSE is authenticated.

Research design: `gateway pair --name <device>` prints an 8-character
Crockford base32 code (single use, 5-minute TTL, 5 attempts).
`POST /api/v1/pair` sets `sid` (opaque 256-bit secret) as
`HttpOnly; Secure; SameSite=Strict; Path=/`. The server stores only
`sha256(sid)`, the device name, and last-seen time. Settings lists devices
and can revoke one (lost-phone risk). CSRF: SameSite=Strict, plus an
`Origin` check on every non-GET, and JSON-only bodies. No session tokens in
JavaScript storage.

HTTPS only. Passkeys are later, not v1.

## Hosting

SSE **must not be buffered**. Send
`Content-Type: text/event-stream; charset=utf-8` and disable proxy
buffering (`X-Accel-Buffering: no`). Cloudflare **quick** tunnels buffer
GET SSE until the connection closes (cloudflared issue #1449, open);
do not use them. A Cloudflare idle timeout of about 100 s is why the 15 s
heartbeat exists.

MVP development hosting is settled ([D23](decisions.md), [prd-mvp.md](prd-mvp.md) §2.3):
the gateway runs on the owner's Mac and is exposed over HTTPS via Tailscale
Serve (`https://<machine>.<tailnet>.ts.net`). This setup is dev-only.
Production hosting ([plan.md](plan.md) item 5) stays open until production.
The production candidates remain:

1. A domain plus a Cloudflare **named** tunnel.
2. A VPS plus Caddy.

Do not pick a production hosting target in code or docs until that item is
decided.

## Invariants

Agents must not break these:

1. The SQLite event log is the source of truth. The client cache may be
   dropped and resynced from `/snapshot`.
2. Domain events and `apply(state, event)` live in `packages/protocol`. The
   PWA never consumes raw Pi events or imports `packages/pi-rpc`.
3. All commands that create or change a task are idempotent.
4. v1 has one project, `general`, and a router stub that always selects it.
   Do not add a throwaway non-project path.
5. Every task runs `new_session` → `set_model` → `set_thinking_level` →
   `get_state` (read back effective values) → `prompt`, awaiting each RPC.
6. Pi is pinned at 1.8.0. Re-record fake-Pi fixtures on any upgrade.
7. The service worker never handles `/api/*` or `/reset*`. `index.html` and
   `sw.js` are `no-cache`; the SW is registered with `updateViaCache: 'none'`.
8. Auth is a typed pairing code in the installed app plus an HttpOnly cookie.
   No bearer tokens in JS, no magic-link or popup sign-in.
9. The PWA and gateway stay same-origin. SSE is fetched, never `EventSource`,
   and must not be buffered by a proxy or tunnel.
10. Do not invent concrete Fast / Normal / Deep model IDs ([D24](decisions.md)
    records the direction; exact IDs are verified before they are committed)
    or a production hosting target ([D23](decisions.md); production hosting
    stays open until production). Full reset signs the device out
    ([D25](decisions.md)).

## Open questions

See the queue in [plan.md](plan.md) and the settled MVP decisions in
[decisions.md](decisions.md) (D20–D28) and [prd-mvp.md](prd-mvp.md):

- **Item 5** — MVP hosting is decided ([D23](decisions.md)): gateway on the
  owner's Mac via Tailscale Serve, dev-only. Production hosting (domain +
  Cloudflare named tunnel, or VPS + Caddy) stays open until production.
- **Item 6** — models direction is decided ([D24](decisions.md)): official
  Grok / Cursor API or SDK; Grok 4.7 or 4.8 with medium reasoning is the
  default candidate; OpenRouter deferred. Exact provider wiring, model IDs
  and Fast / Normal / Deep mapping are verified before any model ID is
  committed.
- **Item 7** — decided ([D25](decisions.md)): Full reset signs the device
  out. Reload app keeps the session. `/reset` performs the same wipe and
  sign-out.

Also decide at setup, in an ADR, not by silent invention: SQLite driver
(`node:sqlite` vs `better-sqlite3`), and schema library (valibot vs zod).
