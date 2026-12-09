# @byarcadia-app/error-reporting

[Sentry](https://sentry.io/) error reporting for Expo apps that sends errors, never what a person
wrote and never the screen. `createSentryOptions` builds the options for the app's own
`Sentry.init`; `createErrorReporter` reports an error tagged with one of the app's operations;
`createErrorBoundary` builds the root layout's `ErrorBoundary`, which reports the render error and
draws the app's crash screen.

## Install

```bash
pnpm add @byarcadia-app/error-reporting @sentry/react-native
```

## Peers

| peer dependency        | version |
| ---------------------- | ------- |
| `@sentry/react-native` | ^8.0.0  |
| `react`                | ^19.0.0 |

## Setup

The app installs Sentry and initializes it once, in a file of its own. The Package builds the
options and never calls `Sentry.init` itself.

```ts
// src/infra/error-reporting/sentry.ts
import { createSentryOptions } from "@byarcadia-app/error-reporting";
import * as Sentry from "@sentry/react-native";

Sentry.init(
  createSentryOptions({
    dsn: process.env.EXPO_PUBLIC_SENTRY_DSN,
    environment: process.env.EXPO_PUBLIC_ENVIRONMENT ?? "unknown",
    keptBreadcrumbCategories: ["expo.updates"],
  }),
);
```

The root layout imports it first, so a throw in a later import's side effects finds Sentry ready:

```tsx
// src/app/_layout.tsx
import "@/infra/error-reporting/sentry";
```

Create the reporter once, typed by the app's own list of operations:

```ts
// src/infra/error-reporting/index.ts
import { createErrorReporter } from "@byarcadia-app/error-reporting";

type Operation = "post.create" | "render" | "settings.export-journal" | "widget.update";

export const { captureException, reportRejection } = createErrorReporter<Operation>();

export { CrashScreen } from "./crash-screen";
```

```ts
try {
  await createPost(text);
} catch (cause) {
  captureException(cause, { operation: "post.create" });
}

void updateWidget().catch(reportRejection("widget.update"));
```

Expo's version check, which `pnpm dlx expo-doctor` runs, holds Sentry to the range the app's Expo
SDK pins. Whether the app needs an `expo.install.exclude` entry for Sentry depends on that pin:

| Expo SDK | `@sentry/react-native` pin | `expo.install.exclude` entry |
| -------- | -------------------------- | ---------------------------- |
| 57       | `~7.11.0`                  | needed                       |
| 58       | `~8.28.0`                  | not needed                   |

A pin inside the peer's `^8.0.0` needs no entry. A pin outside it lags the major the Package
needs: without the entry, `expo-doctor` flags Sentry, and `pnpm expo install --fix` moves it below
the peer's range. On such an SDK the app lists `@sentry/react-native` under `expo.install.exclude`
in its `package.json`, so Expo's version check leaves Sentry alone:

```json
{
  "expo": {
    "install": {
      "exclude": ["@sentry/react-native"]
    }
  }
}
```

SDK 58 is the oldest Expo SDK the Packages support, so an app on a supported SDK needs no entry.

### No Sentry.wrap

The app does not wrap its root in `Sentry.wrap`. The wrapper holds no error boundary, and what it
does add serves nothing this setup sends:

- Its touch boundary records each touch as a breadcrumb, and each rage tap as one more. It labels
  them with the `sentry-label`, `accessibilityLabel`, `aria-label` or `testID` of what was touched,
  or up to 64 characters of its text. Their categories, `touch` and `ui.multiClick`, are not in
  `keptBreadcrumbCategories`, so the breadcrumb filter drops each one.
- Its profiler serves tracing: the app start span and the render spans. `createSentryOptions` sets
  neither `tracesSampleRate` nor `tracesSampler`, so tracing stays off.
- Its feedback provider draws Sentry's feedback form, which the app does not show.

`createErrorBoundary` catches the render errors, as [createErrorBoundary](#createerrorboundary)
shows.

## createSentryOptions

| parameter                  | type                  |                                                   |
| -------------------------- | --------------------- | ------------------------------------------------- |
| `dsn`                      | `string \| undefined` | Sentry stays off without one                      |
| `environment`              | `string`              | the environment each event carries                |
| `keptBreadcrumbCategories` | `readonly string[]`   | the categories a breadcrumb needs to reach Sentry |

It returns `ReactNativeOptions` with:

| option                      | value                           | why                                                          |
| --------------------------- | ------------------------------- | ------------------------------------------------------------ |
| `enabled`                   | `!__DEV__ && dsn !== undefined` | development logs instead of reporting                        |
| `sampleRate`                | `1`                             | every error is sent                                          |
| `sendDefaultPii`            | unset, which is off             | integrations attach no personal data                         |
| `attachScreenshot`          | `false`                         | the screen shows what a person wrote                         |
| `attachViewHierarchy`       | `false`                         | the views on screen and their identifiers stay on the device |
| `enableAutoSessionTracking` | `true`                          | release health counts crash-free sessions                    |
| `beforeSend`                | the scrub                       | see below                                                    |
| `beforeBreadcrumb`          | the breadcrumb filter           | see below                                                    |

Every other option is the app's: spread the result into `Sentry.init` and add it. An app that sets
its own `beforeSend` or `beforeBreadcrumb` replaces the scrub.

### The scrub

`beforeSend` changes each event before it leaves the device:

- It strips the `params:` tail Drizzle appends to a failed query, from the message and from each
  exception value. The params are what a person wrote.
- It drops `extra`.
- It keeps only the breadcrumbs whose category is listed.

`beforeBreadcrumb` drops a breadcrumb whose category is not listed, or that has none, as it is
recorded.

Grateful Me lists only `expo.updates`. The SDK builds that category from its own strings.
`sentry.event` repeats the previous event's message. The other categories can carry what a person
typed or touched.

## createErrorReporter

`createErrorReporter<Operation>()` returns an `ErrorReporter<Operation>`:

| function                                 | what it does                                                     |
| ---------------------------------------- | ---------------------------------------------------------------- |
| `captureException(cause, { operation })` | reports `cause` to Sentry with the tag `operation`               |
| `reportRejection(operation)`             | returns a `.catch` handler that calls `captureException` with it |

- An operation is a tag, never a message: a fixed list cannot carry what a person wrote.
- An `Error` keeps its stack. Any other thrown value is reported as an `Error` with the message
  `A thrown non-Error value`, without the value, which may be a person's text.
- In development, `__DEV__`, it calls `console.log` with `[sentry] <operation>` and the cause
  instead of reporting. `console.error` and `console.warn` would raise LogBox over the screen.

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
// src/app/_layout.tsx
import { createErrorBoundary } from "@byarcadia-app/error-reporting";
import * as SplashScreen from "expo-splash-screen";

import { captureException, CrashScreen, reportRejection } from "@/infra/error-reporting";

export const ErrorBoundary = createErrorBoundary({
  reporter: { captureException, reportRejection },
  renderError: ({ error, retry }) => <CrashScreen error={error} onRetry={retry} />,
  onReported: () => {
    void SplashScreen.hideAsync();
  },
});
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

## Errors

The Package shows nothing. `captureException` and `reportRejection` send an error to Sentry tagged
with its operation. In development, `__DEV__`, they log
`[sentry] <operation>` with the cause and send nothing. An `Error` keeps its stack; any other
thrown value is reported as an `Error` with the message `A thrown non-Error value`, without the
value, which may be a person's text (see [createErrorReporter](#createerrorreporter)).

## Testing

The Package ships no `./testing` entry. Its own tests replace `@sentry/react-native` with a fake and
set `__DEV__` to `false`, and an app's tests do the same to see the call: with `__DEV__` true the
reporter only logs. The boundary's tests render it with React Testing Library under happy-dom.

## Agent skill

The Package ships an agent skill for the Consumer App's coding agent,
`skills/byarcadia-app-error-reporting/`, beside `CHANGELOG.md`. It covers the setup in an Expo
Router app, the app's `Operation` union, what the scrub keeps, which errors to report and which to
show, and the migration between versions, for the version installed. Link it into the app's
`.agents/skills/` and `.claude/skills/` once:

```bash
pnpm dlx skills@1.10.0 sync -a claude-code -y
```

The link points into `node_modules`, so each later install of the Package brings its own skill.

## Source

The code comes from Grateful Me at
[`7093192f`](https://github.com/byarcadia-app/grateful-me-app-v2/commit/7093192f12926283e78363b0402012cf8720e13a):
`src/utils/capture-exception.ts`, `src/utils/sentry-scrub.ts` and the options in
`src/utils/sentry.ts`. The boundary comes from `src/shared-components/crash-screen.tsx` at
[`2776e74`](https://github.com/byarcadia-app/grateful-me-app-v2/commit/2776e74), without its copy
and its look. Grateful Me keeps its own copy.

## License

MIT
