---
"@byarcadia-app/payments": patch
---

The tarball ships an agent skill, `skills/byarcadia-app-payments/`, and `CHANGELOG.md`. The skill
tells a Consumer App's coding agent how to set the Package up in an Expo Router app, which errors to
report and which to show, and how to migrate between versions. `pnpm dlx skills@1.7.4 experimental_sync`
links it into the app's agent skills.
