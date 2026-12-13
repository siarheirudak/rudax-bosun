# rudax-bosun: MVP Product Requirements Document

| Field | Value |
|---|---|
| Status | **Approved** by Sergei (2026-12-13). |
| Date | 2026-12-13 |
| Owner | Sergei (approves scope, reviews and merges every PR) |
| Related | [plan.md](plan.md), [architecture.md](architecture.md), [decisions.md](decisions.md), [ux/quality-bar.md](ux/quality-bar.md), [requirements/pwa-requirements.md](requirements/pwa-requirements.md), [ADR 0002](adr/0002-single-default-project-general.md), [design/README.md](design/README.md) |

Reading rule for agents: this PRD defines the **MVP scope**. Where it narrows
[architecture.md](architecture.md) for the MVP, section 6 lists the exact
delta. Where a recorded decision in [decisions.md](decisions.md) or an ADR
conflicts with this PRD, the agent stops and reports it in the PR
([AGENTS.md](../AGENTS.md) hard rule 6). The MVP decisions are recorded in
[decisions.md](decisions.md) (D20 onward).

The key words MUST, MUST NOT, SHOULD and MAY are used as in RFC 2119.

## 1. Objective and success criteria

### 1.1 Objective

The MVP is **client-first**. Its main goal is to let Sergei feel, on his real
phones, whether the installed PWA behaves like a native mobile app: smooth
motion, correct safe areas, correct keyboard behaviour, correct Back
behaviour, and no lost state after iOS unloads the app.

To support that, the MVP delivers:

1. A **clickable prototype** with two navigation models that Sergei compares
   on his phones: **(A) Inbox of task threads** and **(B) Single continuous
   chat**. Placeholder controls for future features (attach photo/file,
   in-app voice) MAY be visible but disabled, so layout and thumb reach can
   be judged. Demo data is allowed and MUST be isolated for clean removal.
2. A **minimal real backend**: one default project `general` with a minimal
   Pi agent, plain-text LLM chat, a Fast / Normal / Deep selector, and
   status plus final reply only.

The backend keeps the production monorepo shape from
[architecture.md](architecture.md) so later work is additive
([ADR 0002](adr/0002-single-default-project-general.md)).

### 1.2 Definition of Done for the MVP

The MVP is done when all of the following are true, confirmed by Sergei on
the real devices:

| # | Criterion |
|---|---|
| DOD-1 | The PWA installs to the Home Screen on the iPhone 13 mini (installed PWA) and the Galaxy A17 (Chrome / installed PWA): correct icon and name, no white flash at launch. |
| DOD-2 | Pairing with a typed one-time code works **inside the installed iOS PWA**, without leaving to Safari. |
| DOD-3 | Sergei can switch between navigation model A (Inbox) and model B (Single chat), each filled with demo data, and navigate both freely. |
| DOD-4 | A real text message sent from the phone reaches `general` and the final reply appears in the conversation, with a visible "working" status in between. This works in the chosen or in both navigation models. |
| DOD-5 | The Fast / Normal / Deep selector changes the profile used for the task, and the effective profile is stored server-side. |
| DOD-6 | Native-feel checks pass on both phones: safe areas respected, keyboard open/close x10 on the iPhone with no stuck gap and Send tappable, composer never blocked, Back closes the top sheet or returns to the list without leaving the app, scroll and transitions stay smooth (60 FPS target on the A17). |
| DOD-7 | Typing in the composer, backgrounding the installed iOS PWA for 5 minutes and returning keeps the draft and the current screen. |
| DOD-8 | Airplane Mode launch from the Home Screen icon shows the cached UI and a clear offline status. A send interrupted by network loss does not lose the typed text. |
| DOD-9 | Full reset (and `/reset`) wipes origin storage and **signs the device out**; the next screen is the pairing screen. Reload app keeps the session. |
| DOD-10 | Performance budgets from [ux/quality-bar.md](ux/quality-bar.md) are met (LCP, INP, CLS, JS size, 60 FPS). |
| DOD-11 | CI is green on every merged PR (`kit-gate`, unit tests, typecheck, lint, Playwright at 375, 390 and the A17 width). |

After the MVP, Sergei picks one navigation model. Removing the prototype
switch, the unchosen model and all demo data MUST be one small follow-up PR
(see section 4.2).

## 2. Target user, devices and dev hosting

### 2.1 User

One user: Sergei. English UI ([D9](decisions.md)). No multi-user features.

### 2.2 Devices ([D18](decisions.md))

| Device | Role |
|---|---|
| iPhone 13 mini, iOS 27.x, 375 x 812 CSS px | Primary real-device gate (installed PWA) |
| Samsung Galaxy A17, Android 16, Chrome | Primary real-device gate; 412 CSS px in layout tests until verified on device |
| Mac, Safari Web Inspector | Debugging the installed iOS PWA |

Automated layout tests run at 375, 390 and the A17 width in Playwright
WebKit and Chromium mobile, per the quality bar.

### 2.3 Dev hosting topology (MVP only, no domain yet)

- The gateway runs locally on Sergei's Mac and serves the built PWA and
  `/api/v1` on the same origin.
- It is exposed to the phones over **permanent HTTPS via Tailscale Serve**:
  `https://<machine>.<tailnet>.ts.net`. This needs no domain purchase and
  gives a valid certificate, which iOS and Android require for service
  worker registration and Home Screen install.
- This setup is **dev-only**. It is reachable only from devices in Sergei's
  tailnet. It is not the production hosting.
- Plain `http://<ip>:<port>` is not usable for install testing (no secure
  context except `localhost`).
- Cloudflare **quick** tunnels are not used ([architecture.md](architecture.md), Hosting).
- Production hosting (own domain + Cloudflare Named Tunnel, or VPS + Caddy)
  is deferred to post-MVP ([plan.md](plan.md) item 5 stays open for production).
- Because the installed PWA is bound to its origin, changing the host later
  means reinstalling the PWA. That is acceptable for the dev phase.

## 3. Development process

- **Feature tasks** run through the
  `cursor-dev-kit` v0.2.0 conductor pipeline via Cloud Agents. Cloud Agents
  open bot-only PRs; Sergei reviews and merges ([D8](decisions.md), [D19](decisions.md)).
- **Minimal non-feature edits** (small wording or doc tweaks) MAY skip the
  conductor and go directly to a Cloud Agent.
- One task, one branch, one PR. Tests ship with the behaviour they cover.
- Real-device checks are done by Sergei; agents cannot run them. Each UI PR
  MUST list the manual device checks it needs in the PR description.

## 4. Functional scope

### 4.1 Client UX and native feel (primary focus)

All rules in [ux/quality-bar.md](ux/quality-bar.md) and
[requirements/pwa-requirements.md](requirements/pwa-requirements.md) apply.
The MVP MUST include:

| Area | MVP requirement |
|---|---|
| Install | Manifest (`id`, `name`, `short_name`, `start_url`, `scope`, `display: standalone`, colours, 192/512 + maskable icons, screenshots), `apple-touch-icon` 180, iOS meta tags, iOS splash images. iOS install hint (Share -> Add to Home Screen); Android `beforeinstallprompt` button at a contextual moment. |
| Viewport | `viewport-fit=cover`; safe-area insets on header, composer, sheets, toasts; `100dvh` with fallback, never `100vh` for full-screen views. |
| Keyboard | Inputs >= 16 px; `interactive-widget=resizes-content`; `visualViewport` handling on iOS with the defensive keyboard layer (WebKit 329518). Composer and Send stay visible. |
| Motion | Only `transform` and `opacity`. Screen changes use the View Transitions API with a smooth fallback. `prefers-reduced-motion: reduce` skips non-essential motion. Skeletons with reserved sizes instead of layout-shifting spinners. Target: native-like smoothness; the exact transitions are part of what Sergei evaluates. |
| Touch | Hit targets >= 44 x 44 px; `touch-action: manipulation`; no tap highlight; visible `:active` state; immediate feedback without waiting on the network. |
| Back | Sheets, modals and filters push a History API entry; Android Back / back swipe closes the top sheet and does not leave the app. In model A a thread is a full-screen route; Back returns to the inbox and restores scroll position. |
| State recovery | Drafts, selected navigation model, and last open screen are persisted locally; after iOS eviction and relaunch at `start_url`, the user returns to the same screen with the draft intact. |
| Offline | App shell cached; offline launch shows cached UI and a calm offline indicator; requests have timeouts; no infinite spinners. |
| Updates | Service worker update shows a quiet "New version is available - Update" toast; never reloads while the composer has focus or text. `ChunkLoadError` handled by one guarded reload. |
| Recovery | Four layers: Settings (Reload app, Full reset), static `/reset`, boot watchdog in `index.html`, server kill switch (operator-only). |
| Sending | Optimistic: the sent message appears at once (<= 100 ms to a visible pending state). On a failed HTTP send the text is kept and the user can send again (tap Send again, or automatic retry from the local outbox). No dedicated Retry button for agent errors in the MVP; Sergei writes "retry" / "continue" / "clarify" as normal messages. |
| Input | Text only. System keyboard dictation works as normal text input. Placeholder icons for attach photo/file and in-app voice MAY be shown, disabled, labelled "Coming soon" for assistive tech. |
| Visual style | Dark theme, per the quality bar (`<meta name="color-scheme" content="dark">`). Baseline tokens come from Designer's 2026-12-06 mockups (section 4.2.4). |

### 4.2 Isolated A/B prototype and demo data contract

#### 4.2.1 Navigation models

| Model | Home | Conversation | Back |
|---|---|---|---|
| **A. Inbox of task threads** | Task list grouped by state (e.g. Running, Done, Failed). New message is typed in the composer on the inbox and creates a new task thread. | Tapping a card opens that task's thread as a full-screen route. Follow-ups are sent inside the thread. | Back returns to the inbox with scroll restored. |
| **B. Single continuous chat** | One chronological chat with `general`. A new message continues the same conversation. | No separate thread screen required. Running status appears inline. | Back from Settings / sheets returns to the chat. |

Both models MUST use the same composer, profile selector, message bubbles,
status display and Settings, so the comparison is about navigation, not
styling.

Confirmed by Sergei (2026-12-13): model B is a **plain single continuous
chat**. It is not Designer's variant B ("Chat-first", 2026-12-06), which is
one timeline of live task cards with a sticky task strip and threads opening
as bottom sheets. Model B has no task cards, no task strip and no thread
sheets.

#### 4.2.2 Isolation contract

1. All prototype-only code and data live under `apps/pwa/src/prototype/`
   (navigation model B screens if B is later not chosen, the model switch UI,
   demo datasets, demo adapters).
2. There is exactly **one switch** that enables prototype mode (build-time
   flag, e.g. `VITE_PROTOTYPE=1`, or one runtime constant; the architect
   picks one in the prototype task and records it). The model choice A/B inside prototype
   mode is a Settings control that exists only when the switch is on.
3. Production code MUST NOT import from `apps/pwa/src/prototype/` except
   through one registration point guarded by the switch.
4. A CI check MUST fail if any file outside `apps/pwa/src/prototype/`
   imports from it other than the single registration point.
5. Demo data MUST never be written to the gateway or mixed with real
   server data. Demo conversations are rendered from local fixtures only and
   are visually marked (e.g. a small "Demo" label).
6. With the switch off, the production build MUST contain no prototype code
   or demo data (verified by a build test that greps the bundle for demo
   fixture markers).
7. Removal PR (after the MVP, after Sergei's choice): delete the switch, the
   registration point, the unchosen model and the demo data; the chosen model
   moves into normal app code if it lived in `prototype/`. No other files
   change behaviour.

#### 4.2.3 Placeholder controls

Attach photo/file and in-app voice recorder MAY be rendered as disabled
icons in the composer, with `aria-disabled="true"` and an accessible
"Coming soon" label. They MUST NOT request permissions or open pickers.

#### 4.2.4 Design reference

Designer's mobile mockups for the earlier "Projects chat" (2026-12-06) exist
outside the repository:
`/workspace/context-architect/projects/2026-12-06-multiproject-chat-prototype/design/`
(`README.md`, `variant-a/` Inbox-first, `variant-b/` Chat-first,
`variant-c/` Project board). They are **not** in the repo
([design/README.md](design/README.md)). They were drawn for the multi-project
product and include elements out of MVP scope (project chips, clarification
sheets, tool lines, push). Use them as a visual and layout reference only.

Tokens from those mockups (dark): bg `#14161a`, panel `#1b1e24`, line
`#2a2e37`, text `#e6e8ec`, muted `#8b93a1`, accent `#6ea8ff`. State
colours: running `#6ea8ff`, done `#4cc38a`, failed `#f0616d`. Fonts:
Inter (OFL), JetBrains Mono for monospace. Frames were drawn at 390 x 844;
tests still use 375 and the A17 width.

### 4.3 Minimal backend and `general` agent

| Area | MVP requirement |
|---|---|
| Monorepo | `apps/pwa`, `apps/gateway`, `packages/protocol`, `packages/pi-rpc` as in [architecture.md](architecture.md). |
| Project | One project `general`; router stub always selects it ([D2](decisions.md)). |
| Agent | One long-lived `pi --mode rpc` process (Pi pinned at 1.8.0) with its own `--agent-dir` containing a minimal `AGENTS.md`. Plain LLM chat: no web search, no file tools, no MCP, no browser. |
| Worker sequence | `new_session` -> `set_model` -> `set_thinking_level` -> `get_state` (read back) -> `prompt`, awaiting each RPC, as in [architecture.md](architecture.md). |
| Profiles | Fast / Normal / Deep per task ([D3](decisions.md)). Target provider: official Grok / Cursor API or SDK, with Grok 4.7 or 4.8 at medium reasoning as the default candidate for Normal. OpenRouter is deferred as a secondary / fallback provider. The exact provider, SDK wiring, model IDs and thinking-level mapping are verified in an early provider setup task against current official docs and terms of service before any model ID is committed. Provider keys live only in the gateway environment, never in the repo or the PWA. |
| Conversation semantics | Model A: each new message from the inbox starts a task; follow-ups in a thread continue that task's Pi session context. Model B: every message continues the single `general` conversation. The architect defines in the backend task how follow-ups map to Pi sessions while keeping the `new_session` rule of the worker sequence, or reports the conflict. |
| Response delivery | Status + final reply only. The client learns about completion by polling a status/read endpoint or by a minimal event stream; the architect picks one in the backend task. No token streaming. |
| Concurrency | One `general` worker processes tasks one at a time (FIFO queue). A message sent while another task is running is accepted and shown as queued/running. |
| Failures | A failed task shows a Failed state with a short error message in the conversation. The user can reply with a new message. |

### 4.4 Pairing, sessions and Full reset

| Area | MVP requirement |
|---|---|
| Pairing | Operator runs the gateway pairing command on the Mac; it prints a one-time code (design in [architecture.md](architecture.md): 8-character Crockford base32, single use, 5-minute TTL, 5 attempts). The user types it **inside the installed app**. `POST /api/v1/pair` sets the `sid` cookie (`HttpOnly; Secure; SameSite=Strict; Path=/`). No magic links, QR codes or popups. |
| Devices | Several devices (iPhone, Android, Mac) MAY be paired; they see the same server-side data. A device list in Settings is not required for the MVP. |
| Sign out | `POST /api/v1/session/revoke` revokes this device's session. |
| Full reset | **Decided by Sergei on 2026-12-13: Full reset signs the device out.** It calls `/session/revoke` (best effort if offline), clears the cookie, unregisters service workers, clears caches, deletes IndexedDB and other origin storage, then reloads to a clean first-load pairing screen. Confirmation copy says the device will be signed out. Server-side data is not deleted. `/reset` does the same wipe and sign-out. |
| Reload app | Updates the service worker, clears Cache Storage, reloads, keeps the session. |

## 5. Non-goals / out of scope for the MVP

- A second project or a real intent router (only the `general` stub).
- Web Push notifications.
- File, photo or screenshot upload (placeholder icon only).
- In-app voice recording (system keyboard dictation only; placeholder icon only).
- Live token streaming (`message.delta`).
- Tool-step display (`tool.started` / `tool.ended`) in the UI.
- Agent `Clarify` widgets or clarification sheets.
- Dedicated Retry / Cancel buttons in the UI.
- Archive, swipe-to-archive, Undo toasts and other complex custom swipe gestures (Phase 4).
- Production hosting and domain.
- OpenRouter integration (deferred fallback).
- Passkeys, multi-user accounts, device management UI.
- Light theme.

## 6. MVP technical contract delta vs `docs/architecture.md`

| Contract item | Architecture (v1 target) | MVP |
|---|---|---|
| Monorepo layout | `apps/pwa`, `apps/gateway`, `packages/protocol`, `packages/pi-rpc` | **Same, kept.** |
| Event log as source of truth | SQLite append-only `events` | **Kept** (may be minimal, but not replaced by ad-hoc state). |
| `GET /meta` | Version gate | **Implemented.** |
| `POST /pair`, `POST /session/revoke` | Pairing + sign out | **Implemented.** |
| `GET /snapshot` | Full snapshot | **Implemented, minimal** (tasks, messages, profiles). |
| `POST /messages` with `Idempotency-Key` | Idempotent send | **Implemented.** |
| `GET /stream` SSE (fetch, heartbeat, watchdog) | Live events incl. `message.delta` | **Deferred** unless the architect chooses a minimal stream for status/final reply. If deferred, polling is used. |
| `message.delta` | Ephemeral token stream | **Deferred.** |
| `tool.started` / `tool.ended` | Tool progress | **Deferred.** |
| `POST /tasks/:id/clarify` | Clarification answer | **Deferred.** |
| `POST /tasks/:id/{retry,cancel}` | Commands | **Deferred.** |
| `POST /tasks/:id/{archive,unarchive}` | Archive | **Deferred.** |
| `GET /tasks/:id/events` | Thread backfill | **Optional**; snapshot may be enough in MVP. |
| `POST /rum` | Web-vitals beacons | **Deferred** (measure locally). |
| `GET /reset` | Static reset page | **Implemented**, signs out. |
| Full reset sign-out | Open (plan item 7) | **Yes, signs out** (Sergei, 2026-12-13). |
| Hosting | Domain + Named Tunnel, or VPS + Caddy | **Dev-only:** Mac + Tailscale Serve. Production item stays open. |
| Models | Open (plan item 6) | **Direction set:** official Grok / Cursor API or SDK; Grok 4.7/4.8 medium reasoning default candidate; OpenRouter later. Exact IDs verified in an early provider setup task. |
| Navigation | Inbox-first recommended in quality bar | **A and B both built** behind the prototype switch until Sergei chooses. |
| Client cache (IndexedDB) | `meta`, `tasks`, `events`, `outbox`, `drafts` | **Kept**; drafts required; outbox at least for failed sends. |

## 7. Task breakdown

Task decomposition is **not** part of this PRD. It is generated separately by
the architect with the `/prd-decompose` workflow (for example as
`docs/tasks-mvp.md`) and approved by Sergei before implementation starts.

## 8. Risks and open points

| # | Item | Handling |
|---|---|---|
| R1 | Provider/SDK availability, model names and ToS for using Grok / Cursor models from a self-hosted gateway are unverified. | An early provider setup task verifies this before model IDs are committed. |
| R2 | Follow-ups vs the mandatory `new_session` per task rule. | Architect resolves in the backend task or reports a conflict. |
| R3 | Galaxy A17 CSS viewport (412) unverified. | Verify on device when the install shell is built. |
| R4 | Tailscale must be installed and HTTPS certificates enabled in the tailnet. | Check during the first device install. |
| R5 | Tailscale Serve behaviour with long-lived streams is unverified. | Only relevant if the backend task chooses a stream; test then. |

## 9. Recorded decisions

The MVP decisions from this PRD are recorded in [decisions.md](decisions.md)
as D20-D28 (2026-12-13), including: model B is a plain single continuous
chat, and the ADR 0002 clarification that the backend and the `general`
skeleton are permanent while only the isolated `apps/pwa/src/prototype/`
A/B toggle and demo data are temporary.
