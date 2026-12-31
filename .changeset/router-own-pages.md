---
"@byarcadia-app/agent-skills": patch
---

`byarcadia-app-stack-rules` says that an app turns expo-router's sitemap off, with `sitemap: false` of the `expo-router` plugin, and has a `+not-found` route that leads to its first screen: any link opens the router's own pages, and the sitemap ends a Release build. An app that already runs adds both, then makes a new build. Run the skills sync after the bump. Nothing breaks.
