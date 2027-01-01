---
"@byarcadia-app/agent-skills": minor
---

`byarcadia-app-stack-rules` says how an app opens a detail from outside its stack, by a link, another tab or a sheet, so that it shows the item asked for and "<" leads to the list: no `dangerouslySingular` that ignores the id, no `router.dismissTo` to a detail, and one function for every such move. `byarcadia-app-polish` gains a step that checks the moves between screens, with the app closed and open, and a toast over each kind of screen that ends in a button. An app whose `[id]` route shares one screen between ids shows an old item after a link: drop that `dangerouslySingular` and copy the Starter's `routes.test.ts`. Run the skills sync after the bump. Nothing breaks.
