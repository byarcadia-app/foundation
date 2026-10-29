---
"@byarcadia-app/payments": minor
---

`onTrackEvent` receives its params as `PaymentsEventParams`, a record of string, number or boolean
values, now exported from the Package. A handler typed with `Record<string, unknown>` still fits;
a call to the context's `onTrackEvent` passes only values of those three types.
