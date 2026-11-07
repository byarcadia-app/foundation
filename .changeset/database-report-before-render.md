---
"@byarcadia-app/database": patch
---

`MigrationGate` reports a failed migration or a broken foreign key to `onError` before the error
screen or the app's screens run their `useEffect` mount effects. Their `useLayoutEffect`s still run
first.
