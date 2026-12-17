---
"@byarcadia-app/ui": minor
---

**Breaking:** every `onError` of the Package gets a namespaced `UiOperation`, `ui.<unit>.<event>`, in place of a bare tag, and `UiErrorHandler` types `operation` as `UiOperation`. An app's `Operation` union includes `UiOperation` in place of the tags it retyped:

```diff
+ import type { UiOperation } from "@byarcadia-app/ui";
+
  export type Operation =
    | "person.create"
-   | "light"
-   | "medium"
-   | "heavy"
-   | "success"
-   | "warning"
-   | "error"
-   | "selection"
-   | "load"
-   | "reduceMotion"
-   | "reduceTransparency";
+   | UiOperation;
```

| was                   | is                                                               |
| --------------------- | ---------------------------------------------------------------- |
| `light` … `selection` | `ui.haptics.light` … `ui.haptics.selection` (`HapticsOperation`) |
| `load`                | `ui.acknowledgements.load`                                       |
| `reduceMotion`        | `ui.reduceMotion.read`                                           |
| `reduceTransparency`  | `ui.reduceTransparency.read`                                     |
| `titleArrivedChange`  | `ui.scrollHeader.titleArrivedChange`                             |
| `unavailable`         | `ui.openMail.unavailable`                                        |
| `openOutside`         | `ui.openOutside.open`                                            |

A Sentry search or alert on an old tag moves to the new one.

**Breaking:** `react-native-gesture-handler` `^2.28.0 || ^3.0.0` is a new peer, which `UiProviders` imports at the Package's entry. HeroUI Native already lists it as its own peer, so an app on HeroUI installs it.

Add `UiProviders`, the providers of the app's root in one: the gesture root, `ReduceMotionBridge`, `KeyboardProvider`, `HeroUINativeProvider`, with its animations off under Reduce Motion and the app's `toastPlacement`, and `UiProvider`. Add `UndoToast` and `UNDO_MS`, a HeroUI toast with one action whose action drops under the label at the accessibility sizes. Add `usePaletteColor` and `usePaletteColors`, which read theme tokens as strings for a native prop. Add the Settings sections `HelpSection` (Rate, Share and Contact support), `AppFooter` (the version line and the maker) and `UsageSwitch` (the "Share anonymous usage" switch), each with the app's words, addresses, version source, analytics calls and stored value as props.
