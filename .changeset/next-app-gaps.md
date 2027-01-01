---
"@byarcadia-app/agent-skills": minor
"@byarcadia-app/database": patch
"@byarcadia-app/storage": patch
"@byarcadia-app/ui": patch
---

The skills close what a new app met by hand. Nothing breaks.

- `byarcadia-app-design`: a screen is done once it was seen where it is tightest, on the smallest iPhone, in the longest language and at the largest text size.
- `byarcadia-app-stack-rules`: one line for each Package says when to install it, since a Package that is not installed brings no skill.
- `byarcadia-app-app-setup` and `byarcadia-app-release` say when to set `EXPO_PUBLIC_APP_STORE_ID`, without which Settings shows no Rate and no Share, and `byarcadia-app-polish` takes the lowest iOS from `ios.deploymentTarget`.
- `byarcadia-app-storage` lists what "Delete all data" forgets: files made for a share, files still being made, and iCloud copies that show up later.
- The samples of `byarcadia-app-database`, `byarcadia-app-storage` and `byarcadia-app-ui` import the database through `@/db`, as the Layers ask, and the migration gate stands in `src/db/database-gate.tsx`.
