---
"@byarcadia-app/scripts": minor
---

`bascripts simulator <agent-device arguments>` runs the app's own `agent-device` on the iOS
simulator of the worktree it runs in: the one `dw-sdlc-simulators` in the git directory lists,
passed as `--platform ios --udid`. With no booted one it says how to create or start it, and it never
picks a simulator because it is booted. Nothing breaks. An app with a wrapper of its own for this
installs `agent-device` as before and deletes the wrapper.
