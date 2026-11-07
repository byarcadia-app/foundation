---
"@byarcadia-app/database": patch
---

The README and the skill say when `MigrationGate` reports to `onError` relative to the app's screens'
`useLayoutEffect` and `useEffect`. When `isSeeded()` reads `false` as the gate mounts, a broken
foreign key is reported before the app's screens mount.
