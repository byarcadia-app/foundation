---
"@byarcadia-app/error-reporting": patch
---

The tarball ships an agent skill, `skills/byarcadia-app-error-reporting/`, and `CHANGELOG.md`. The skill
tells a Consumer App's coding agent how to set the Package up in an Expo Router app, how its errors
become messages, and how to migrate between versions. `pnpm dlx skills@1.7.4 experimental_sync`
links it into the app's agent skills.
