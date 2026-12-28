---
"@byarcadia-app/agent-skills": patch
---

An app that `pnpm new-app` makes from this release with `--widgets` or `--live-activity` passes
`pnpm peers check`: the release holds `expo-router` at 58.0.33, the newest patch that takes the
`@expo/ui` which `expo-widgets` takes. In an app that has either and holds a later patch, pin
`expo-router` to 58.0.33 and have its Dependabot ignore it.
