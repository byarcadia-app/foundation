---
"@byarcadia-app/i18n": patch
---

The tarball ships an agent skill, `skills/byarcadia-app-i18n/`, and `CHANGELOG.md`. The skill tells
a Consumer App's coding agent how to set the Package up in an Expo Router app, why the plural rules
go in before `init`, how the app keeps its own react-i18next, and how to migrate between versions.
`pnpm dlx skills@1.7.4 experimental_sync` links it into the app's agent skills.
