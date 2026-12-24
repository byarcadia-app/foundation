---
"@byarcadia-app/scripts": minor
---

`bascripts mcp setup` registers `astro` in user scope, so the keyword tool answers in every
repository of the account after one run. `expo` stays in the local scope of the project. Nothing
breaks: a server that is registered already is left as it is. A project that holds `astro` in its
local scope keeps it; to move it, run `claude mcp remove astro --scope local` there, then
`pnpm mcp:setup`.
