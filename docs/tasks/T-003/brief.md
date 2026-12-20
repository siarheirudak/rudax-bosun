# T-003: Pairing, session cookie, and sign-out API

- Source: docs/prd-mvp.md §4.4, §6, DOD-2
- Depends on: T-002
- Order: 4
- Security: required (pairing codes, session cookies, CSRF/origin checks, and sign-out)

## Goal
Let the operator mint a one-time pairing code and let a client exchange it for an HttpOnly session cookie, then revoke that session, so later UI work can pair inside the installed PWA.

## Acceptance criteria
1. The gateway pairing command (architecture name: `pair`) prints an 8-character Crockford base32 code that is single use, expires after 5 minutes, and allows 5 attempts.
2. `POST /api/v1/pair` with a valid `{code, deviceName}` returns success and sets cookie `sid` with `HttpOnly; Secure; SameSite=Strict; Path=/`. The server stores only `sha256(sid)`, the device name, and last-seen time.
3. An invalid, expired, reused, or sixth-attempt code returns an RFC 9457 error and does not set `sid`.
4. `POST /api/v1/session/revoke` with a valid `sid` revokes that device session. A later authenticated request with the same cookie is rejected.
5. Several devices may pair; each has its own session. Authenticated reads of shared server data are allowed for every valid session.
6. Non-GET `/api/v1` requests reject a missing or foreign `Origin` and reject non-JSON bodies. No session token is returned in a JavaScript-readable body or stored for JS.

## Non-goals / constraints
- No pairing screen UI (T-005), no device-management list, no passkeys, no magic links, no QR codes.
- HTTPS is required for the `Secure` cookie; local automated tests may use the gateway test harness.
- DL-1 (high): cookie session auth matches architecture.md; `EventSource` is unused.

## PRD references
- §4.4 Pairing, Devices, Sign out
- §6 `POST /pair`, `POST /session/revoke`
- DOD-2 pairing with a typed one-time code

## Verification
- Automated: tests for code TTL, single use, 5-attempt lock, cookie flags, revoke, multi-device sessions, and Origin/JSON checks.
- Manual (owner, for example on real devices): run the pairing command on the Mac and confirm a code is printed. Full in-app pairing is T-005.

## Route
conductor

## Owner decisions
- Scope simplification: Build Inbox-only (Model A only) for MVP. Drop Model B (single continuous chat) and drop the A/B prototype navigation switcher to keep the MVP simpler. (owner, 2026-12-20)
