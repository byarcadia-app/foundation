---
"@byarcadia-app/agent-skills": minor
---

Add the `byarcadia-app-polish` skill, one pass over the whole app before a store build. It looks at
every screen on the smallest iPhone, on iPhone Duo folded and open, at the largest text, in dark mode
and in the longest language, runs the app's replays of its critical paths, and answers with one list
of defects, each with a screenshot, a size and a proposal. Nothing breaks. Run
`pnpm dlx skills@1.10.0 sync -a claude-code -y` after the bump.
