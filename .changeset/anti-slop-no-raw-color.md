---
"@byarcadia-app/anti-slop": minor
---

A new rule, `no-raw-color`, keeps an app's colours on its theme. It reports a hex or a colour
function, such as `rgb()` or `oklch()`, in any string or template outside the app's palette file. Its
one option, `palette`, is that file's path from the app's root, and the message names it. Without
it, the rule reports every file. The change breaks no app: like every rule here, it stays off until
the app lists it:

```json
{ "anti-slop/no-raw-color": ["error", { "palette": "src/theme/palette.ts" }] }
```
