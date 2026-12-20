# ADR 0004: Schema library Valibot

Date: 2026-12-20

## Status

Accepted

## Context

Shared protocol schemas and inferred types live in `packages/protocol`
([architecture.md](../architecture.md)). The library was left open between
Valibot and Zod. Research preferred Valibot for bundle size. T-001 requires
an ADR that picks one library if it meets the protocol needs.

Protocol validation needs object schemas, literals, string and number
constraints, `parse` / `safeParse`, and TypeScript output inference. The
same schemas will later run in the gateway and in the PWA, so client bundle
size matters.

Verified at setup on Node `v24.24.0`:

- `valibot@1.6.0` (npm latest on 2026-12-20; architecture snapshot 1.6)
- `zod@4.6.7` (npm latest on 2026-12-20; architecture snapshot 4.6)
- A Valibot object schema matching the planned `GET /api/v1/meta` shape
  parsed a valid payload and rejected `protocol: 2` via `safeParse`

Both libraries can express those protocol shapes. Valibot is modular and
tree-shakeable, which keeps unused validators out of the PWA bundle. Zod
has a larger ecosystem, but the protocol package does not need OpenAPI
generation or Zod-specific adapters for the MVP.

## Decision

Use Valibot for protocol schemas, pinned at `1.6.0`.

`packages/protocol` owns the schemas. Gateway and PWA code import those
schemas; they do not introduce a second validator.

## Consequences

Protocol types are inferred from Valibot schemas (`InferOutput`). Later
tasks add command, event, and snapshot schemas in the same library. The
PWA can import only the validators it uses.

If a later integration requires a Zod-only adapter, wrap at that boundary
rather than switching the protocol package.

## Alternatives considered

- **Zod 4.6.** Meets the same validation needs and has broader ecosystem
  use. Rejected because Valibot also meets the protocol needs and is the
  smaller client-side choice named in architecture research.
