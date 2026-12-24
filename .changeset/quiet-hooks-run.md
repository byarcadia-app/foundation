---
"@byarcadia-app/agent-skills": patch
---

The `byarcadia-app-app-setup` skill has no git hooks step: the Starter holds them, and the install of
`pnpm new-app` turns them on. A commit lints and formats the staged files, and a push runs
`pnpm check`.
