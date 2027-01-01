---
"@byarcadia-app/anti-slop": minor
---

Adds `no-component-as-navigator-function`, which refuses a component given by name where Expo Router
calls a function, such as `screenLayout` or the `header` option. Its hooks run as the navigator's, and
the app crashes when their count changes. Pass a render function instead:

```diff
- <Stack screenLayout={SheetLayout} />
+ <Stack screenLayout={(props) => <SheetLayout {...props} />} />
```
