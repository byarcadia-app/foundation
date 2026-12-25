---
"@byarcadia-app/agent-skills": patch
---

The `byarcadia-app-app-setup` skill asks whether the new app starts with a widget, a Live Activity or
both, passes the answer to `pnpm new-app` as `--widgets` and `--live-activity`, and says what the dev
does in their Apple account for the extension and its app group. Nothing breaks: an app that is set up
already runs none of it.
