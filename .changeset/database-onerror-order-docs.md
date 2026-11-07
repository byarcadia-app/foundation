---
"@byarcadia-app/database": patch
---

The README and the skill say when `MigrationGate` calls `onError` for a failed migration or a broken
foreign key. The call comes before the error screen or the app's screens run their `useEffect` mount
effects, and after the `useLayoutEffect` of a screen that mounts in the same React commit. When
`isSeeded()` reads `false` as the gate mounts, a broken foreign key is reported before the app's
screens mount: they mount after the seed has run.
