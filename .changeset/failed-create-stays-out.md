---
"@byarcadia-app/scripts": patch
---

The command that `bascripts simulator` prints when a worktree has no simulator, and its README, record a new one only when `simctl create` succeeds. A failed `create` no longer leaves its error text in `dw-sdlc-simulators` as if it were a simulator.
