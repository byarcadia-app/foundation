---
"@byarcadia-app/agent-skills": minor
---

Add the `byarcadia-app-copy` skill, a review of an app's words in every language it ships: the app,
its App Store listing or its store images. Each Locale gets an agent of its own, and the answer is one
table of proposals per language; nothing changes before the dev agrees. Nothing breaks. Run
`pnpm dlx skills@1.10.0 sync -a claude-code -y` after the bump.
