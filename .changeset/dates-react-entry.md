---
"@byarcadia-app/dates": minor
---

**Breaking:** `useNow` comes from its own entry, `@byarcadia-app/dates/react`. `@byarcadia-app/dates` keeps every other export and loads neither `react` nor `react-native`, so a vitest run on Node imports it with no `react-native` stand-in. `useNow` leaves the root entry with no `@deprecated` minor before it: a deprecated root export would keep `react-native` in the entry the pure functions load.

```diff
- import { timeLabel, useNow } from "@byarcadia-app/dates";
+ import { timeLabel } from "@byarcadia-app/dates";
+ import { useNow } from "@byarcadia-app/dates/react";
```

A test config that aliases `react-native` to a stand-in and inlines `@byarcadia-app/dates` with `server.deps.inline` for the pure functions alone drops both. A test that renders `useNow` keeps the stand-in.
