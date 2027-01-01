---
"@byarcadia-app/agent-skills": patch
---

The `byarcadia-app-app-setup` skill asks whether the new app can keep a copy of its data in the person's iCloud, passes the answer to `pnpm new-app` as `--backup`, and says what the dev does in their Apple account for the container. Nothing breaks: an app that is set up already runs none of it.
