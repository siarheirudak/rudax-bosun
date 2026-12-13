# rudax-bosun: decision log

Newest last. Each entry: date, decision, why. Changing a decision = a new entry that supersedes the old one (never edit history). Significant architecture decisions also have ADRs in [`docs/adr/`](adr/).

| # | Date | Decision | Why |
|---|---|---|---|
| D1 | 2026-12-06 | Mobile PWA, installable on iOS and Android | The owner mostly uses the phone |
| D2 | 2026-12-06 | v1 has one default project `general`; router stub always picks it | No throwaway test; router plugs in later without rework. See [ADR 0002](adr/0002-single-default-project-general.md) |
| D3 | 2026-12-06 | Model and reasoning level chosen per task (Fast/Normal/Deep) | Different tasks need different models |
| D4 | 2026-12-06 | Follow the owner's PWA requirements spec, not dogmatically 100% | Goal is exceptionally high-quality UX |
| D5 | 2026-12-06 | Settings has a full reset (4 layers per research) | Past iOS stale-cache problems |
| D6 | 2026-12-06 | Everything covered by tests; long-proven practices; quality over speed | Owner's standard |
| D7 | 2026-12-06 | Public repo, not prepared for outside contributions; tidy enough to show | Showcase, not a community project |
| D8 | 2026-12-06 | All commits and PRs come from the bot account, as in the owner's other projects | Nothing is ever written under the owner's personal account |
| D9 | 2026-12-06 | English for repo, docs and UI | Owner's choice |
| D10 | 2026-12-06 | Working name `projects-chat` will be replaced | The owner wants a better name |
| D11 | 2026-12-06 | Questions are settled one at a time, in queue order ([plan.md](plan.md)) | Owner: no rush |
| D12 | 2026-12-06 | Project name: `rudax-bosun` (supersedes D10) | Bosun relays orders from the bridge to the crew: one chat routes tasks to project agents; pairs with rudax-keel. `rudax-bosun` free on npm and on GitHub; bare "bosun" is taken (bosun-monitor/bosun, and AI-agent tools virtengine/bosun, yetidevworks/bosun), so always use the prefixed name |
| D13 | 2026-12-06 | License: Apache-2.0 (replaces MIT draft in repo) | Permissive like MIT plus explicit patent grant and trademark clause; trusted by corporate legal teams; fits a showcase repo for CTO-level clients |
| D14 | 2026-12-06 | GitHub host: the owner's GitHub profile, next to rudax-keel. The owner creates the empty repo and grants the bot account write access; all writes via the bot account only | One profile as the showcase CTOs see; same route as keel |
| D15 | 2026-12-06 | No SECURITY.md, CONTRIBUTING, Code of Conduct or issue/PR templates for now (supersedes D7 detail) | Repo is a showcase, not open for contributions; revisit before first public release |
| D16 | 2026-12-06 | Repository re-initialized so history starts clean (no cleanup commits) | Owner's request |
| D17 | 2026-12-06 | All coding inside the repository is done by cloud agents. The owner and Context Architect discuss and decide; Context Architect turns decisions into tasks for cloud agents. Cloud agents must get full project context from the repo itself (incl. the UX quality bar and responsiveness techniques) | Separation of deciding from building; context lives in files, not in chat |
| D18 | 2026-12-06 | Test devices: iPhone 13 mini (iOS 27.x, 375x812 CSS px viewport) and Samsung Galaxy A17 (Android 16, Chrome); Mac available for Safari Web Inspector. Automated tests must include the 375 px and the A17 viewport, not only 390 px | Real devices are the acceptance gate (requirements spec, section 6) |
| D19 | 2026-12-06 | Cloud-agent route: cloud agents push and open PRs only through the GitHub connection already configured in their environment (connected to the bot account); no tokens or credentials in the repo or tasks; agents never merge or approve; the owner sets up the GitHub repo and adds the bot account as collaborator later | Same proven route as his other projects; a human always merges |
