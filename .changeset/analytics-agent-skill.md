---
"@byarcadia-app/analytics": patch
---

The tarball ships an agent skill, `skills/byarcadia-app-analytics/`, and `CHANGELOG.md`. The skill
tells a Consumer App's coding agent how to set the Package up in an Expo Router app, why the
allowlist drops an event the registry lacks, how to track another Package's events, which of its
errors to report, and how to migrate between versions. `pnpm dlx skills@1.7.4 experimental_sync`
links it into the app's agent skills.
