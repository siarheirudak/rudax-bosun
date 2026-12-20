# T-001: Monorepo scaffold, quality toolchain, and CI

- Source: docs/prd-mvp.md §3, §4.3, §6, DOD-11
- Depends on: none
- Order: 1
- Security: required (adds the application dependency graph, lockfile, and CI that later tasks build on)

## Goal
Create the empty production monorepo and the commands that CI will run, so later feature tasks land on a pinned Node/pnpm workspace with lint, typecheck, unit tests, and Playwright already wired.

## Acceptance criteria
1. The repository contains pnpm workspaces for `apps/pwa`, `apps/gateway`, `packages/protocol`, and `packages/pi-rpc`, with `packageManager` and `.nvmrc` pinned to Node 24 LTS.
2. Root scripts exist and exit 0 on the empty scaffold: `pnpm test`, `pnpm lint`, `pnpm typecheck`, and `pnpm build`. `AGENTS.md` Commands lists those four scripts instead of `none`.
3. Lint is Biome; typecheck is `tsc --noEmit`; unit tests are Vitest; layout tests are Playwright. Each package has a TypeScript project that typechecks.
4. A GitHub Actions workflow runs `kit-gate` (already present), unit tests, typecheck, lint, and Playwright. Playwright projects include mobile viewports 375, 390, and 412 CSS px in WebKit and Chromium.
5. The SQLite driver (`node:sqlite` vs `better-sqlite3`) and the schema library (valibot vs zod) are recorded in new ADRs in the same PR. Prefer `node:sqlite` if it is stable on Node 24; prefer valibot if both schema libraries meet the protocol needs.
6. No application feature behaviour is implemented: the PWA may render a static placeholder, and the gateway may export an empty module. No provider model IDs are committed.

## Non-goals / constraints
- Do not implement pairing, Inbox, Pi, or the demo isolation switch in this task.
- Do not invent Fast / Normal / Deep model IDs (D24).
- Do not pick a production hosting target (D23).
- DL-1 (high): architecture.md is the stack contract; snapshot versions are verified and pinned in the lockfile at setup.
- DL-1 (medium): `node:sqlite` is acceptable only after a Node 24 stability check in this task; otherwise `better-sqlite3`.
- Route is `direct` because this task sets up the project before feature tests exist.

## PRD references
- §3 Development process
- §4.3 Monorepo
- §6 MVP technical contract delta (monorepo layout kept)
- DOD-11 CI is green on every merged PR

## Verification
- Automated: `pnpm test`, `pnpm lint`, `pnpm typecheck`, and `pnpm build` exit 0; CI workflow runs those jobs plus Playwright at 375, 390, and 412.
- Manual (owner, for example on real devices): none for this scaffold.

## Route
direct

## Owner decisions
- Scope simplification: Build Inbox-only (Model A only) for MVP. Drop Model B (single continuous chat) and drop the A/B prototype navigation switcher to keep the MVP simpler. (owner, 2026-12-20)
- Q1: A — Model A (Inbox of task threads) is the only navigation model (no switcher, no Model B). (owner, 2026-12-20)
