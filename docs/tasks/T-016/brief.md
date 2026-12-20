# T-016: Isolated demo Inbox data

- Source: docs/prd-mvp.md §4.2, DOD-3 (demo navigation only)
- Depends on: T-008, T-013
- Order: 16
- Security: required (local demo fixtures must stay isolated from authenticated server data)

## Goal
Let the owner load marked local demo Inbox threads from Settings, navigate them like live Inbox threads, and leave demo mode without mixing fixtures into gateway data.

## Acceptance criteria
1. Live conversations remain the default. Settings contains a control that loads demo Inbox data and a control that returns to live data.
2. Demo conversations render from local fixtures only. Each demo card and thread shows a visible `Demo` mark. Demo data is never written to the gateway and never mixed into the live snapshot lists.
3. Demo fixtures include at least one Running task, one Done task, and one Failed task, each with at least one message. Example Done title: `Demo: Lisbon packing list`.
4. In demo mode the owner can open a demo thread and use Back to the demo Inbox with scroll restored. Composer send in demo mode does not call `POST /api/v1/messages`.
5. All demo-only code and fixtures live under `apps/pwa/src/prototype/`. Exactly one switch enables demo mode. DL-0 choice for this task: build-time flag `VITE_DEMO=1`. The Settings demo control exists only when that switch is on.
6. Production code outside `apps/pwa/src/prototype/` does not import that folder except through one registration point guarded by the switch. A CI check fails if any other file imports from `apps/pwa/src/prototype/`.
7. With `VITE_DEMO` unset, the production build contains no demo fixture markers. A build test greps the bundle for those markers and fails if any are present.
8. There is no Model B demo dataset and no A/B navigation switcher.

## Non-goals / constraints
- Do not build Model B or the A/B prototype switcher.
- Post-MVP removal of the demo switch, registration point, and fixtures is out of this task.
- DL-1 (high): demo mode replaces the Inbox list with marked local fixtures; live and demo items are not shown together.
- DL-1 (high): demo mode is browse-only for sends, because fixtures must never be written to the gateway.
- DL-1 (medium): MVP phone builds used for owner evaluation set `VITE_DEMO=1` so the Settings toggle exists.
- DL-1 (medium): demo mode is persisted across relaunch so the last demo screen can restore; Full reset clears it.

## PRD references
- §1.1 demo data allowed and isolated
- §4.2.1 Model A navigation (Inbox only)
- §4.2.2 Isolation contract, applied to demo data after the A/B drop
- §4.2.3 placeholders already handled in T-012
- DOD-3 remainder after owner drop: navigate demo-filled Inbox threads
- D27 temporary demo data

## Verification
- Automated: tests for default live Inbox, Settings load/unload demo, `Demo` marks, no gateway writes in demo mode, import-boundary CI check, and production-bundle grep with the switch off.
- Manual (owner, for example on real devices): on a paired phone, confirm live Inbox first, load demo data from Settings, open a demo thread, go Back, then return to live data and confirm live tasks are unchanged.

## Route
conductor

## Owner decisions
- Scope simplification: Build Inbox-only (Model A only) for MVP. Drop Model B (single continuous chat) and drop the A/B prototype navigation switcher to keep the MVP simpler. (owner, 2026-12-20)
- Q1: A — Model A (Inbox of task threads) is the only navigation model (no switcher, no Model B). (owner, 2026-12-20)
- Q3: A — Live conversations by default, plus a Settings toggle that loads local, marked, server-isolated demo Inbox data. (owner, 2026-12-20)
