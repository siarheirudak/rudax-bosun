# T-009: Provider verification and profile mapping

- Source: docs/prd-mvp.md §4.3, §6, §8, DOD-5
- Depends on: T-001
- Order: 3
- Security: required (provider credentials, official API/SDK choice, and secret handling)

## Goal
Verify the official Grok / Cursor provider path against current docs and terms of service, then record the Fast / Normal / Deep mapping without putting keys in the repo or the PWA.

## Acceptance criteria
1. The task records, in repo docs produced by this task, the verified provider, SDK or API, and whether Grok 4.7 or 4.8 at medium reasoning is usable as the Normal default candidate.
2. Fast, Normal, and Deep each map to a verified model ID and thinking level. Those IDs live in gateway configuration, not in PWA source.
3. Provider keys are read only from the gateway environment. A test fails if a key-shaped secret is committed, and the PWA bundle contains no provider key.
4. If verification shows the official path is unavailable or disallowed, the task stops and reports that result; it does not silently switch to OpenRouter.
5. Until this task lands, no other task commits concrete model IDs.
6. The recorded mapping includes the Pi `set_model` and `set_thinking_level` values the worker will send, and notes that unsupported thinking levels may be clamped.

## Non-goals / constraints
- Do not implement the Pi worker (T-010) or the profile selector UI (T-012).
- OpenRouter stays deferred.
- DL-1 (high): D24 direction stands; this task verifies, it does not reopen the provider family unless verification fails.
- This task may add documentation and gateway config; it must not put secrets in git.

## PRD references
- §4.3 Profiles
- §6 Models
- §8 R1
- DOD-5 Fast / Normal / Deep selector and server-side effective profile
- D24 models direction

## Verification
- Automated: tests that gateway config loads the three profiles from environment/config and that the PWA build output contains no provider key material.
- Manual (owner, for example on real devices): confirm the gateway environment on the Mac has the provider key and that a documented smoke call to the verified provider succeeds.

## Route
conductor

## Owner decisions
- none
