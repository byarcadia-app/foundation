---
"@byarcadia-app/storage": patch
---

The tarball ships an agent skill, `skills/byarcadia-app-storage/`, and `CHANGELOG.md`. The skill
tells a Consumer App's coding agent how to set the Package up in an Expo Router app, what an entry's
schema takes, why a value reads as its default, how to move values the app stored before, and how to
migrate between versions. `pnpm dlx skills@1.7.4 experimental_sync` links it into the app's agent
skills.
