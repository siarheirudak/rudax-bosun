# ADR 0002: Single default project `general` in v1

Date: 2026-12-06

## Status

Accepted

## Context

The product is one chat front end in front of several project-scoped Pi
agents. A later router will classify intent, run the task when confidence is
high enough, and ask which project to use when it is not.

We considered shipping a throwaway “hello world” path that talks to a single
model (or an echo stub) with no project or router, then replacing it once
routing exists. That path would have to be deleted, and the client, job
queue, and worker contract would likely be rewritten.

We also considered waiting until a real classifier and a second project exist
before writing any runtime. That delays a usable, installable PWA and still
leaves the first project’s shape undefined.

## Decision

Version 1 ships a real, keepable skeleton with exactly one project,
`general`:

- The gateway, job queue, and event stream are the production contract, not a
  demo.
- There is one Pi worker (`pi --mode rpc`) with its own `--agent-dir` and
  `projects/general/`.
- The router is a stub that always selects `general`. When a second project
  is added, the stub is replaced by an intent classifier; the rest of the
  system should not need to be redesigned.
- `general` is for questions that do not belong in a more specific project.
  It is not a dumping ground: a recurring theme there is a signal to add a
  dedicated project.
- v1 `general` has no browser, MCP, or access to other project trees. Wider
  permissions are added deliberately later.

There is no throwaway prototype in this line of work.

## Consequences

The first installable PWA already talks to the real gateway and a real
project worker, so later routing work is additive. We must avoid stuffing
unrelated work into `general`. Until a second project exists, the classifier
cannot be calibrated in production; that work waits on labeled examples and
another project definition.

## Alternatives considered

- **Echo stub or single chat-bound model, no project.** Faster to demo,
  discarded later. Rejected: we would throw away the first implementation.
- **Wait for a multi-project classifier before any PWA.** Avoids a stub
  router, but delays installability and still needs a default project.
