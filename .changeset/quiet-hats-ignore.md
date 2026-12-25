---
"@byarcadia-app/scripts": patch
---

`bascripts skills sync` passes `--no-gitignore`, so `skills` 1.11.0 and later leave the app's
`.gitignore` as it is. Nothing breaks: an earlier `skills` ignores the flag.
