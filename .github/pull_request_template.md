# Pull request template

PR body template for chain runs. The conductor reads this file before opening the draft PR and fills every section by copying values from files (`task.md`, `log.md`, reports, CI output). PRs created by an agent do not get this template automatically, so the conductor writes the body from it explicitly. It never paraphrases a verdict and never invents a value. A missing required item (AC matrix, risk score, UI artifacts when the UI changed, rollback) means ESCALATE and no PR.

```
## Task
T-NNN <title>. Problem: <one line>. Spec: docs/tasks/<T-NNN>/task.md. Out of scope: <from task.md>

## Gate
tracker gate: GO at HEAD <sha>. Lock: <sha>. Security: required | skipped (architect's flag)

## Risk score (review priority only; never approves)
| Damage | Blast radius | Behavioural complexity |
|---|---|---|
| low/medium/high + one-line reason | low/medium/high + one-line reason | low/medium/high + one-line reason |
Scored by: code-reviewer. Checked by: auditor (present and justified). Unknown = high.

## Acceptance criteria
| AC | Test(s) | Code location |
|---|---|---|
(from the architect's AC -> test matrix in task.md; every AC has at least one test and a code location, verified by the checkers)

## Stages and roles
<log.md rows: stage, role, status, HEAD sha>
Model per role: <role: model>. Source per role: the `model` field of the role's first tool event in the guard log (`events.jsonl`, child conversation id from `children.jsonl`), else the card's `model:` value; say which.

## Verdicts
<role: DONE at <sha>, report path, findings verified / backlog counts>

## Evidence
CI final: <command>, exit <n>, tests <pass>/<total>, E2E <pass>/<total>, Lighthouse <scores>
Size: <git diff --shortstat base...HEAD>
UI: <link to the artifacts on the agent page>, or "no UI change". Never embed screenshot URLs in the description.

## Rollback
Mode: plain code | feature flag | migration | API change | irreversible (from the architect). How: <steps>

## Open for the owner
<decisions, accepted risks, or none>

## Backlog
<minor findings and their files>

## Process files
none touched (or ESCALATED)
```

## Rules for the fields

- **Risk score.** Three axes, each low, medium or high with a reason: damage (what breaks and how badly if wrong), blast radius (how many users, data or components), behavioural complexity (branching, state, concurrency, timing). Unknown or unjustified is high. The code-reviewer scores; the auditor checks that the score exists and each axis is justified; the developer and the conductor never score. The score sets review priority for the owner and never auto-approves or blocks. Wording of the scoring rules goes into the code-reviewer and auditor role cards (P31).
- **AC matrix.** Comes from the architect's spec (P32). The conductor copies it; the test-reviewer, code-reviewer and auditor verify rows against tests and code. A row without a test or location is a blocker found by a checker, not fixed by the conductor.
- **Rollback.** Mode and steps come from the architect's plan in `task.md`. The conductor copies; the code-reviewer verifies the plan matches the change.
- **Size.** Changed lines from `git diff --shortstat`, base: the PR base branch named in `AGENTS.md` (`main`).
- **Model per role.** Evidence of which model actually ran each role. The log field is preferred; the card value is a fallback and the section must say which one it used (the log field is still an open probe, R-1b).
- **Artifacts.** Screenshots, videos and logs are linked from the agent page. No public image URLs and no embedded screenshots in the description (P24).
- **Process files.** The section must say none touched. A feature PR that changes `.cursor`, `.github`, `AGENTS.md` or `scripts/kit` is an ESCALATE (P15).
