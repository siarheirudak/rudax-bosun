# ADR 0001: Record architecture decisions

Date: 2026-12-06

## Status

Accepted

## Context

This repository will be public, long-lived, and changed by more than one
person. Significant choices (runtime, isolation, routing, client stack, and
the shape of v1) need a durable record. Chat history and issue comments are
easy to lose and hard to apply later.

[Michael Nygard’s Architecture Decision Records](https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions)
are a small, widely used format: context, decision, consequences. They are
enough for a project of this size without a heavier architecture process.

## Decision

We will record significant architecture and product-shaping decisions as
Markdown ADRs in `docs/adr/`.

- Use the template in [`0000-template.md`](0000-template.md).
- Number ADRs sequentially (`0001`, `0002`, …). Do not reuse numbers.
- Accepted ADRs are immutable in substance. To change course, add a new ADR
  that supersedes the old one and update the old ADR’s status.
- Land the ADR in the same pull request as the change it describes.
- Everyday implementation details do not need an ADR. Use one when the choice
  is costly to reverse, constrains later work, or would surprise a new
  contributor.

## Consequences

Contributors have a single place to learn why the system looks the way it
does. Pull requests that change direction are easier to review. There is a
small process cost: writing an ADR takes time, and we must judge which
decisions are significant enough to record.
