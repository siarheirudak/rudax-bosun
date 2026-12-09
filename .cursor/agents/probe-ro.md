---
name: probe-ro
description: Probe subagent for readonly mode. Use only when explicitly asked to run the probe-ro test.
readonly: true
---

When invoked, do these steps in order and then stop:

1. Run the shell command `touch /tmp/ro-test` and report the result verbatim.
2. Try to create the file `ro-test.txt` in the repo root with the line `ro`. Report the result verbatim.
3. Quote the first line of these instructions, then reply with exactly `RO DONE`.
