---
"@byarcadia-app/ui": minor
---

`ui` adds three ready motions that wrap any view: `EntranceMotion` fades and lifts it in,
`WorkingMotion` breathes it for as long as it is mounted, and `SuccessMotion` pops it in with a
bounce. Under Reduce Motion the entrance and the success only fade, and the loop stands still.
Nothing breaks: a view with no motion draws as before.
