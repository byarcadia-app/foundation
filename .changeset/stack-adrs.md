---
"@byarcadia-app/agent-skills": patch
"@byarcadia-app/ui": patch
---

The `byarcadia-app-app-setup` skill links the foundation ADRs behind the release-age excludes, the blocked `@sentry/cli` script and the migrations folder. The `ui` README and skill say that a button that opens a sheet calls `router.navigate`, never `router.push`, so a double tap opens one sheet.
