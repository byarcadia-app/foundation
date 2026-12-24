---
"@byarcadia-app/agent-skills": minor
---

Add the `byarcadia-app-feedback` skill, which takes the dev's rough list of remarks to tickets and,
after the merge, to a verdict on each remark by a fresh agent on screenshots. Nothing breaks. Run
`pnpm dlx skills@1.10.0 sync -a claude-code -y` after the bump.
