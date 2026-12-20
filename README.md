# rudax-bosun

A mobile-first, installable Progressive Web App that talks to a self-hosted
gateway. A bosun relays orders from the bridge to the crew: one chat routes
tasks to per-project [Pi](https://github.com/earendil-works/pi) agents
(`pi --mode rpc`).

**Status:** pre-alpha / foundation phase. The pnpm monorepo scaffold and
quality toolchain are in place. Application feature behaviour has not been
written yet.


## What it is

You install the PWA on a phone (Add to Home Screen on iOS and Android) and
chat with it. A gateway in front of the agents owns the job queue and routes
each message to a project. Each project has its own Pi process, workspace,
and (later) isolated browser and credentials.

Version 1 ships with a single default project, `general`, for questions that
do not belong elsewhere. The router is a stub that always selects `general`.
A real intent classifier will be added when a second project appears. There
is no throwaway prototype: the v1 shape is the one we intend to keep.

The PWA is served by the same origin as the gateway and calls relative
`/api/…` URLs, so the front end follows the server you load it from.

## Planned architecture

```mermaid
flowchart LR
  PWA[Installable PWA] --> GW["Gateway\n(job queue, router)"]
  GW --> PI["Pi worker\n(one process per project)"]
```

In v1 the router always selects the `general` worker. Later workers (for
example `site` or `music`) attach beside it without changing the client
contract.

## Documentation

- [PWA requirements](docs/requirements/pwa-requirements.md) — installability,
  mobile UX, acceptance metrics, and recovery (including a full reset)
- [MVP PRD](docs/prd-mvp.md) — approved scope and success criteria for the MVP
- [Plan](docs/plan.md) — phases, question queue, and work so far
- [Decision log](docs/decisions.md) — dated working decisions
- [Architecture decision records](docs/adr/) — significant decisions, Nygard style
- [Design notes](docs/design/README.md) — mockups currently live outside this repo
- [Changelog](CHANGELOG.md)

## Development

Use Node 24 LTS (see `.nvmrc`) and the pnpm version pinned in
`package.json`.

```bash
pnpm install
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm test:e2e
```

### Local gateway

Build the PWA and start the gateway on one origin:

```bash
pnpm build
pnpm --filter @rudax-bosun/gateway start
```

The start command listens on HTTP at `127.0.0.1:8787` unless `HOST` or
`PORT` is set. It serves the built PWA from `apps/pwa/dist` and opens the
SQLite file at `BOSUN_DB_PATH` or `var/bosun.sqlite`.

This origin can later be published as `https://<machine>.<tailnet>.ts.net`
with Tailscale Serve. This task does not configure Tailscale.

Commit messages follow [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/).

## License

Licensed under the [Apache License, Version 2.0](LICENSE).
Copyright 2026 Siarhei (Sergei) Rudak. See [NOTICE](NOTICE).
