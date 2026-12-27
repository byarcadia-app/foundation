---
"@byarcadia-app/agent-skills": minor
---

An agent finds each of the eight skills by its description, runs only the steps a request needs, and reads the App Store data in one place.

- Each description opens with what the skill does and when to use it, so a client that cuts it short keeps both.
- `byarcadia-app-polish` answers a question about one condition, such as iPhone Duo, or a request for the replays alone, with those steps and no others.
- `byarcadia-app-release` holds the App Store data in `references/store-data.md`: the brand and the Locales, the record's id, the first pull, the prices files and their checks in the Gate. `byarcadia-app-app-setup` ends with the keys.
- `byarcadia-app-polish` answers whether the app is ready for a build, and `byarcadia-app-release` whether the release is.
- `byarcadia-app-stack-rules` says where `@expo/ui` ends: sheets, settings rows and switches come from `@byarcadia-app/ui`, and a native control it lacks from `@expo/ui`.
- `byarcadia-app-design` reads a craft skill that is not synced at the commit the Package pins.

Nothing breaks. Run `pnpm dlx skills@1.10.0 sync -a claude-code -y` after the bump.
