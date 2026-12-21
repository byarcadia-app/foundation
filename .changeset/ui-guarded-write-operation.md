---
"@byarcadia-app/ui": minor
---

**Breaking:** `useGuardedWrite` takes the app's `Operation` union as a type argument, the way
`createErrorReporter<Operation>()` takes it, and its `operation` is a tag of that union. A tag outside
the union fails `tsc`, and so does a call that names no union. Write each call as
`useGuardedWrite<Operation>("entry.save", notice)`, and add to the union each tag it lacks.

```diff
- const guard = useGuardedWrite("saveEntry", notice);
+ const guard = useGuardedWrite<Operation>("entry.save", notice);
```
