---
"@byarcadia-app/database": patch
---

The README and the skill say that `MigrationGate` reports a failed migration or a broken foreign key
to `onError` before the error screen or the app's screens run their `useEffect`, and after the
`useLayoutEffect` of a screen that mounts in the same React commit as the report. When `isSeeded()`
reads `false` as the gate mounts, a broken foreign key is reported before the app's screens mount.
Their Errors table gives the same order for a failed migration: `renderError` builds the error
screen, and `onError` with `"migrate"` reports before that screen paints or runs its `useEffect`
mount effects.
