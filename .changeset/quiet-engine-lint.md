---
"@byarcadia-app/oxlint-config": minor
---

**Breaking:** the preset refuses more of what an app writes, and `antiSlop` names a rule that only the
`@byarcadia-app/anti-slop` release beside this one registers, so an app takes both in one commit.

- `oxc/no-accumulating-spread` fails a reducer that copies its accumulator.
- The `vitest` rules of the `correctness` and `suspicious` categories run, such as a test left on
  `.only` or `.skip`, an unawaited `expect(…).resolves` and a `toThrow()` with no message. `expect`
  takes a message, and a test may assert through a helper named `expect…`.
- `toSorted` fails outside test files, since the shipped Hermes lacks it.
- `antiSlop` turns on `anti-slop/no-component-as-navigator-function`.

```diff
- const sorted = items.toSorted(compare);
+ const sorted = [...items].sort(compare);
```

`propertyBans()` holds the `toSorted` ban, `propertyBans({ runsInNode: true })` leaves it out, and the
`object` of `RestrictedProperty` is optional. `./testing` adds `routeProblems`, which reports a detail
route whose `dangerouslySingular` ignores the id. The README's "Fixing what the preset reports" names
the fix of each report.
