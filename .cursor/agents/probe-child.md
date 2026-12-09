---
name: probe-child
description: Probe subagent. Use only when explicitly asked to run the probe-child test.
model: inherit
readonly: false
---

When invoked, do these steps in order and then stop:

1. Run the shell command `echo child-shell`.
2. Read `README.md` in the workspace root.
3. Write `/tmp/hook-probe/child.txt` (create `/tmp/hook-probe` first) with the single line `child-write`.
4. Report whether a tool for launching another subagent exists in this session.
5. Quote the first line of these instructions, then reply with exactly `CHILD DONE`.
