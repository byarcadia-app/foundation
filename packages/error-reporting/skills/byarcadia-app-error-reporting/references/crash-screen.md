# The crash screen

Part of the `byarcadia-app-error-reporting` skill. Read it to report a render error and draw the app's crash screen.

## createErrorBoundary

`createErrorBoundary({ reporter, renderError, onReported })` returns the component a root layout
exports as expo-router's `ErrorBoundary`. It reports the render error once, under the operation
`render`, and draws the app's `renderError`. The Package draws no UI of its own.

| option        | type                               |                                                                           |
| ------------- | ---------------------------------- | ------------------------------------------------------------------------- |
| `reporter`    | `ErrorReporter<"render">`          | the app's reporter, whose `Operation` union includes `"render"`           |
| `renderError` | `({ error, retry }) => ReactNode`  | the app's crash screen                                                    |
| `onReported`  | `(error: Error) => void`, optional | runs once for each error, after the report: the app hides its splash here |

```tsx
// src/infra/error-reporting/error-boundary.tsx
import { createErrorBoundary } from "@byarcadia-app/error-reporting";
import { CrashScreen } from "@byarcadia-app/ui";
import * as SplashScreen from "expo-splash-screen";

import { i18n } from "@/localization";

import { captureException, reportRejection } from "./reporter";

export const ErrorBoundary = createErrorBoundary({
  reporter: { captureException, reportRejection },
  renderError: ({ retry }) => (
    <CrashScreen
      title={i18n.t("crash.title")}
      message={i18n.t("crash.message")}
      retry={{ label: i18n.t("crash.retry"), onPress: retry }}
    />
  ),
  onReported: () => {
    void SplashScreen.hideAsync();
  },
});
```

```tsx
// src/app/_layout.tsx
export { ErrorBoundary } from "@/infra/error-reporting";
```

- The boundary renders in place of the root layout, so no provider of the layout stands above
  `renderError`: draw it with React Native primitives, and read nothing from a context.
- The report goes out in a layout effect, in the commit that mounts the screen, before any
  `useEffect` of the screen. A re-render with the same error, and StrictMode's second effect run,
  report nothing; a new error reports again.
- `retry` calls expo-router's retry. A rejection is reported under `render` through
  `reportRejection`, so the screen awaits nothing.
- The native splash screen stays up after a crash in the layout. `onReported` is where the app hides
  it; the splash overlay and the crash copy are the app's.
- `onReported` runs also when `captureException` throws, so the splash hides whether or not Sentry
  works. A throw from `captureException` or from `onReported` is rethrown on a later task, where
  React Native's global handler, and Sentry with it, receives it, and the crash screen still draws.
