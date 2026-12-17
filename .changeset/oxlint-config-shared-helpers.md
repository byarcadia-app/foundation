---
"@byarcadia-app/oxlint-config": minor
---

Adds `packageCandidateOverrides` to `./layers`, the `./anti-slop` entry with the `antiSlop` preset (the plugin and its 30 rules, with the database owner and the raw-color off-list as options), and the `./testing` entry with `lintImports`, a run of the installed oxlint over fixture imports that shows which one an app's config refuses, with an optional imported `name` for a pair that takes only some names.
