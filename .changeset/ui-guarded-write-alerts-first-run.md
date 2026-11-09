---
"@byarcadia-app/ui": minor
---

`ui` exports the guarded write, the native alerts and the first-run gate as Grateful Me runs them:

- `useGuardedWrite(operation, notice)` allows one write in flight; a failure calls the app's `onError(cause, { operation })` and shows the notice.
- `showNotice`, `showDestructiveConfirm` and `useAlerts` open the system's alerts, with button labels from `UiProvider`.
- `FirstRunGate` is the index route that replaces on the app's first-run flag, and `createRedirectSystemPath` is the `redirectSystemPath` guard for `+native-intent.tsx`: before the first run a cold link goes to the gate and a warm one is dropped.
- `goBackOrHome` and `useGoBackOrHome` go back, or replace with the home href when nothing is under the screen. `BackHeader` calls `goBackOrHome`.

**Breaking:** `UiProvider` requires `labels`, the app's words for the alert buttons, and takes an optional `onError`.

```diff
- <UiProvider haptics={haptics} glassEffect={GlassEffect} symbols={Symbols} router={router}>
+ <UiProvider
+   haptics={haptics}
+   glassEffect={GlassEffect}
+   symbols={Symbols}
+   router={router}
+   labels={{ done: t("common.done"), cancel: t("common.cancel"), confirm: t("common.confirm") }}
+   onError={captureException}>
```
