---
"@byarcadia-app/anti-slop": minor
---

`max-ternary-depth` reports a ternary nested more than two levels deep. A ternary inside another passes; a third level is reported once, at the outermost ternary. The chain runs on through parentheses, `as`, `satisfies`, `!` and `<T>`, and a ternary inside a call, a function or JSX starts its own count. Like every rule here, it stays off until the app lists it:

```json
"anti-slop/max-ternary-depth": "error"
```
