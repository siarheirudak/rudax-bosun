# ADR 0003: SQLite driver `better-sqlite3`

Date: 2026-12-20

## Status

Accepted

## Context

The gateway stores the append-only event log in SQLite
([architecture.md](../architecture.md)). The driver was left open between
Node's built-in `node:sqlite` and `better-sqlite3`. Architecture asked for a
Node 24 stability check before choosing `node:sqlite`. T-001 requires that
check and an ADR in the same pull request.

The check ran on this setup environment:

- Node: `v24.24.0` (LTS Krypton, `process.release.lts === "Krypton"`)
- Bundled SQLite: `3.54.1` (`process.versions.sqlite`)
- Official Node 24.24.0 SQLite docs
  (`https://nodejs.org/docs/latest-v24.x/api/sqlite.json`):
  `"stability": 1`, `"stabilityText": ".2 - Release candidate."`
- Node stability index: 1.2 is still experimental. Release-candidate APIs
  are not covered by semantic-versioning guarantees and are not recommended
  for production.

Runtime evidence for `node:sqlite` on Node `v24.24.0`:

- `import { DatabaseSync } from 'node:sqlite'` succeeded with empty stderr
  under `--trace-warnings` and `--pending-deprecation`. No
  `ExperimentalWarning` was emitted.
- `PRAGMA journal_mode = WAL` returned `wal`. `-wal` and `-shm` files were
  created beside the database file.
- Prepared `INSERT` and `SELECT` statements wrote and read two event rows.
- Reopening the file kept `journal_mode=wal` and both rows.

Runtime evidence is not enough. The brief prefers `node:sqlite` only if it
is stable on Node 24. On Node 24.24.0 it is a release candidate, not
Stability 2.

`better-sqlite3@13.2.0` was then checked on the same Node `v24.24.0`:

- Package engines: `node >=22`
- Load, WAL mode, prepared statements, and reopen all succeeded with no
  process warnings
- SQLite version reported by the driver: `3.54.1`

## Decision

Use `better-sqlite3` as the gateway SQLite driver, pinned at `13.2.0`.

Do not use `node:sqlite` while Node 24 still documents it as Stability 1.2
(release candidate). Revisit only after Node marks `node:sqlite` Stability 2
on the Node 24 line, in a new ADR.

## Consequences

The gateway depends on a native addon. `better-sqlite3@13.2.0` ships
platform prebuilds, including linux-x64, so this setup did not need a local
compile. WAL mode and prepared statements are available for the event log.

T-002 can open the event-log database with this driver. This scaffold only
adds a smoke test; it does not create the production schema.

## Alternatives considered

- **`node:sqlite` on Node 24.24.0.** Built-in, no native addon, WAL and
  prepared statements worked, and no warnings were emitted. Rejected because
  the module is still a release candidate on Node 24, so it fails the
  stability bar in the T-001 brief.
