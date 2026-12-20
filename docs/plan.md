# rudax-bosun: plan

Status: **Phase 0, foundation** (all queue questions settled; MVP defined in [prd-mvp.md](prd-mvp.md)). Updated 2026-12-13.
Rules: quality over speed; one question at a time; English everywhere; every decision goes to [decisions.md](decisions.md).

## Phases

| # | Phase | Status | Exit check |
|---|---|---|---|
| 0 | Foundation: name, license, hosting, models, test devices, repo order | in progress | All questions in the queue below decided and logged |
| 1 | Install shell: manifest, icons, splash, safe areas, keyboard, offline screen, SW updates, 4-layer reset, pairing login, CI | not started | Install + reset checklist passes on the owner's phones; CI green |
| 2 | Inbox + thread with project `general`, Fast/Normal/Deep | not started | A task runs end to end from the phone |
| 3 | Resilience: iOS eviction, network loss, event resume, Undo | not started | Manual scenarios from the requirements spec pass |
| 4 | Polish: gestures, transitions, skeletons, badges | not started | Web-vitals budgets + Designer review pass |
| 5 | Web Push | later | |

## Done so far

- 2026-12-06 Mobile design variants (Designer): A Inbox-first recommended; variant B explained.
- 2026-12-06 Technical research: internal research notes (not in repo).
- 2026-12-06 Local git repository re-initialized as `rudax-bosun` with a single clean commit (D16).
- 2026-12-06 Name chosen: `rudax-bosun` (D12).
- 2026-12-06 License chosen: Apache-2.0 (D13).
- 2026-12-06 GitHub host chosen: the owner's GitHub profile (D14); repo created later by the owner.
- 2026-12-06 Way of working: all repo coding by cloud agents; decisions made in discussion (D17).
- 2026-12-06 Test devices fixed (D18).
- 2026-12-06 Cloud-agent GitHub route agreed (D19).
- 2026-12-06 Repo cleanup: no contribution scaffolding; tracking lives in `docs/` (D15, D16).

## Question queue (Phase 0, in order)

1. ~~Project name~~ decided: `rudax-bosun` (D12)
2. ~~License~~ decided: Apache-2.0 (D13)
2b. ~~GitHub host~~ decided: the owner's GitHub profile (D14)
3. ~~Repo cleanup~~ decided: drop contributor scaffolding, Apache-2.0, re-init history (D15, D16)
4. ~~Test phones~~ decided: iPhone 13 mini iOS 27.x, Galaxy A17 Android 16, Mac for Web Inspector (D18)
4b. ~~Cloud-agent route~~ decided (D19): GitHub repo created; bot-only commits and PRs, the owner reviews and merges. Process for feature vs minimal edits: D26
4c. ~~Context pack for cloud agents~~ decided: root `AGENTS.md` index, UX quality bar, architecture and requirements are in the repo with `cursor-dev-kit` v0.2.0
5. ~~Hosting~~ for the MVP: gateway on the Mac via Tailscale Serve, dev-only (D23). Production hosting (domain + Cloudflare named tunnel, or VPS + Caddy) stays open until production
6. ~~Models for Fast / Normal / Deep~~ direction decided (D24): official Grok / Cursor API or SDK, Grok 4.7/4.8 medium reasoning default candidate, OpenRouter later; exact wiring verified in an early setup task
7. ~~Does Full reset sign the device out?~~ decided: yes (D25)
8. ~~Security contact email~~ decided: no SECURITY.md for now (D15); revisit before first public release

## MVP

- 2026-12-13 MVP scope approved in [prd-mvp.md](prd-mvp.md) (D20-D28).
- Next step: run `/prd-decompose` on [prd-mvp.md](prd-mvp.md) to produce the MVP task breakdown as `docs/tasks/<T>/brief.md` files, then implement the tasks through the conductor.
