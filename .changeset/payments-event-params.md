---
"@byarcadia-app/payments": minor
---

`onTrackEvent` receives its params as `PaymentsEventParams`, a record of string, number or boolean
values, which the Package exports. A handler typed with `Record<string, unknown>` fits it; a call to
the context's `onTrackEvent` passes only values of those three types.
