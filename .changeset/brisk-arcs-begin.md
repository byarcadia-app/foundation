---
"@byarcadia-app/agent-skills": patch
---

The `byarcadia-app-app-setup` skill starts a new app with `pnpm new-app`, which copies foundation's
Starter, and keeps only what a copy cannot do: the name and bundle id, analytics or none, git hooks,
the remote repository, the EAS project, Sentry, the keys and the App Store data, each with who does
it. It no longer says how to write a config file, the root layout or the agent docs of an app, and
`references/config-files.md` is gone with them. Nothing breaks: an app that is set up already runs
none of it.
