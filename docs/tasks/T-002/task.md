# T-002: Gateway origin, version gate, and event log

- Source: `docs/tasks/T-002/brief.md`
- Security: required
- Security reason: introduces the same-origin HTTP gateway, SQLite persistence, untrusted HTTP input, and new runtime dependencies.

## Goal

Stand up the Hono gateway so it serves the built PWA and `/api/v1` on one origin, exposes `GET /api/v1/meta`, and stores an append-only SQLite event log as the source of truth.

## Acceptance criteria

1. `createGateway({ staticRoot, dbPath, buildId })` serves files from `staticRoot` and `/api/v1` on one origin. `GET /` and `GET /index.html` return the `staticRoot` `index.html` body. `GET /api/v1/meta` on that same origin returns the meta JSON from criterion 2. No response `Location` header and no HTML or JSON body contains an absolute `http://` or `https://` API origin.
2. `GET /api/v1/meta` with no `Cookie` and no `Authorization` header returns HTTP 200, `Content-Type` starting with `application/json`, and a body that `ProtocolMetaSchema` accepts: `{ "buildId": "<the createGateway buildId>", "protocol": 1, "minClient": 1, "serverTime": "<ISO-8601 UTC>" }`. For `buildId: "t-002-test"` the body `buildId` is `"t-002-test"`, `protocol` is `1`, and `minClient` is `1`. `serverTime` equals `now().toISOString()` when `now` is supplied.
3. `openEventLog(dbPath)` creates SQLite table `events` with columns `seq INTEGER PRIMARY KEY`, `ts`, `type`, `task_id`, and `data`. After `append({ type: "task.created", taskId: "task-1", data: { clientMsgId: "m1" } })` and `append({ type: "task.status", taskId: "task-1", data: { status: "running" } })`, `list()` returns those two rows in `seq` order: first `seq === 1`, `type === "task.created"`, `taskId === "task-1"`, `data` deep-equal to `{ clientMsgId: "m1" }`; second `seq === 2`, `type === "task.status"`, `taskId === "task-1"`, `data` deep-equal to `{ status: "running" }`. Each `ts` is a non-empty string. Reopening the same `dbPath` still returns both rows in that order. The public event-log API has `append`, `list`, and `close` only.
4. Every `/api/*` response, including `GET /api/v1/meta` and `GET /api/v1/missing`, sends `Cache-Control: no-store`. `GET /` and `GET /index.html` send `Cache-Control: no-cache`. A file served from `/assets/app.abc123.js` under `staticRoot` sends `Cache-Control: max-age=31536000, immutable`.
5. `GET /api/v1/missing` returns HTTP 404, `Content-Type` starting with `application/problem+json`, `Cache-Control: no-store`, and a JSON body that `ProblemDetailsSchema` accepts with `type: "about:blank"`, `title: "Not Found"`, `status: 404`, and `instance: "/api/v1/missing"`. `POST /api/v1/meta` returns HTTP 405 with the same problem media type and a body with `type: "about:blank"`, `title: "Method Not Allowed"`, `status: 405`, and `instance: "/api/v1/meta"`.
6. `README.md` documents the local start sequence: `pnpm build`, then `pnpm --filter @rudax-bosun/gateway start`. The start command listens on HTTP at `127.0.0.1:8787` unless `HOST` or `PORT` is set, serves the built PWA from `apps/pwa/dist`, and opens the SQLite file at `BOSUN_DB_PATH` or `var/bosun.sqlite`. The README states that this origin can later be published as `https://<machine>.<tailnet>.ts.net` with Tailscale Serve, and that this task does not configure Tailscale.
7. Files under `apps/pwa/src` and `apps/pwa/index.html` contain no absolute `http://` or `https://` URL for the API. Any PWA request path for the gateway API is a relative URL whose pathname starts with `/api/v1/`.
8. `@rudax-bosun/gateway` depends on `hono@4.13.27`, `@hono/node-server@2.1.13`, `better-sqlite3@13.2.0`, and workspace package `@rudax-bosun/protocol`. Protocol validation uses `valibot@1.6.0` from `@rudax-bosun/protocol` only.

## Non-goals / constraints

- No pairing, messages, Pi worker, or SSE stream in this task.
- Do not use Cloudflare quick tunnels.
- Production hosting stays open (D23). This task does not configure Tailscale.
- DL-1 (high): MVP hosting remains the owner's Mac plus Tailscale Serve; this task only makes the origin serveable.
- Inbox-only MVP: this gateway has no Model B conversation resource.
- SQLite driver is `better-sqlite3@13.2.0` (ADR 0003). Do not use `node:sqlite`.
- Schema library is `valibot@1.6.0` (ADR 0004). Do not add Zod.
- DL-1 (high): HTTP framework stays on the architecture snapshot line `hono@4.13.27`, with `@hono/node-server@2.1.13` as the Node adapter. Do not move to Hono 5 in this task.
- DL-1 (high): MVP `minClient` is `1`, matching `protocolVersion`.
- DL-1 (medium): `events.data` is stored as JSON text; `events.ts` is `Date.toISOString()`; `events.task_id` is nullable TEXT; `openEventLog` sets `PRAGMA journal_mode = WAL`.
- DL-1 (medium): default listen address is `127.0.0.1:8787` so Tailscale Serve can proxy to localhost later.
- Do not invent Fast / Normal / Deep model IDs (D24).
- Do not add task, message, session, or queue tables in this task. Architecture projections wait for the tasks that write those rows.

## Key interfaces / contracts

### Protocol (`packages/protocol`)

Existing:

- `protocolVersion = 1`
- `ProtocolMetaSchema` / `ProtocolMeta` for `{ buildId, protocol, minClient, serverTime }`

Added:

- `minClientVersion = 1`
- `ProblemDetailsSchema` / `ProblemDetails` with required `type` (URI string), `title` (non-empty string), and `status` (integer 400–599), and optional `detail` and `instance` strings.

### Event log (`apps/gateway`)

```ts
export type EventInput = {
  type: string;
  taskId: string | null;
  data: unknown;
};

export type EventRecord = {
  seq: number;
  ts: string;
  type: string;
  taskId: string | null;
  data: unknown;
};

export type EventLog = {
  append(event: EventInput): EventRecord;
  list(): EventRecord[];
  close(): void;
};

export function openEventLog(dbPath: string): EventLog;
```

`openEventLog` creates the database file and `events` table when they are missing. `append` assigns the next `seq` and `ts`, stores `data` as JSON, and returns the stored record. `list` returns every row ordered by ascending `seq`.

### Gateway (`apps/gateway`)

```ts
export type GatewayOptions = {
  staticRoot: string;
  dbPath: string;
  buildId: string;
  now?: () => Date;
};

export type Gateway = {
  fetch(request: Request): Response | Promise<Response>;
};

export function createGateway(options: GatewayOptions): Gateway;

export type StartGatewayOptions = {
  staticRoot?: string;
  dbPath?: string;
  buildId?: string;
  hostname?: string;
  port?: number;
};

export type RunningGateway = {
  url: string;
  close(): Promise<void>;
};

export function startGateway(options?: StartGatewayOptions): Promise<RunningGateway>;
```

`createGateway` opens the event log at `dbPath`, serves `staticRoot`, and handles `/api/v1`. Tests call `gateway.fetch(new Request("http://bosun.test/api/v1/meta"))`. `startGateway` is the process entry used by `pnpm --filter @rudax-bosun/gateway start`. Defaults: `staticRoot` = `apps/pwa/dist` resolved from the repository root, `dbPath` = `BOSUN_DB_PATH` or `var/bosun.sqlite`, `buildId` = `BUILD_ID` or the gateway package version `"0.0.0"`, `hostname` = `HOST` or `"127.0.0.1"`, `port` = `PORT` or `8787`. `RunningGateway.url` is `http://<hostname>:<port>`.

Keep the existing `gatewayPlaceholder` export so the T-001 scaffold test still imports.

## Assumptions

- DL-1 (high): architecture.md already chose Hono on Node; pinning the current 4.13 patch is setup verification, not a new stack choice.
- DL-1 (high): `@hono/node-server@2.1.13` declares peer `hono@^4`, so it matches the pinned Hono line.
- Tests may point `staticRoot` at a temporary directory that contains `index.html` and optional `/assets/*` files; they do not need a prior Vite build for criteria 1–5.
