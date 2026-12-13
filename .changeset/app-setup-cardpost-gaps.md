---
"@byarcadia-app/agent-skills": patch
"@byarcadia-app/database": patch
---

The `byarcadia-app-app-setup` skill names the newest SDK 58 template version in place of a `sdk-58` tag the template lacks, drops the `metro.config.js` directives a fresh install reports as unused, imports Sentry from `init` as Daylight Arc does, and adds a step for the hooks, the workflows, the shared `.claude/settings.json`, the acknowledgements and the Gate a new app takes on day one, each Step with when it joins. It says which docs an app writes and which it links: a stack ADR is cited from foundation, never copied. The `database` README and the skill wire the database with the app's first table.
