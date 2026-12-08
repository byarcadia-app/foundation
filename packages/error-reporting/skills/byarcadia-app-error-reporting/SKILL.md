---
name: byarcadia-app-error-reporting
description: Set up, use and upgrade @byarcadia-app/error-reporting, Sentry error reporting for a byArcadia Expo Router app. The app calls Sentry.init with createSentryOptions, whose scrub keeps what a person wrote off Sentry, and createErrorReporter returns captureException and reportRejection typed by the app's own Operation union. Use when the app adds Sentry or error reporting; when it reports a caught error, a rejected promise or another Package's onError; when it adds an operation or a breadcrumb category; when it asks what an event carries to Sentry; or when it bumps @byarcadia-app/error-reporting to a version with breaking changes.
---

# @byarcadia-app/error-reporting

This skill ships inside the Package, so it describes the version installed in
`node_modules/@byarcadia-app/error-reporting`. Its README sections below are copied from that
version's README.

## When to reach for it

- The app reports its errors to Sentry, and never what a person wrote, the screen or the views on
  it.
- It tags each report with the operation that failed, from a fixed list, rather than a message.
- Its development build logs an error instead of reporting it.

Call `@sentry/react-native` directly for the rest of Sentry: its Expo config plugin and Metro
config, source maps, and any option `createSentryOptions` leaves unset. The app owns the
SDK, so every Sentry call stays in reach; [What the scrub keeps](#what-the-scrub-keeps) says what
each one sends.

## Set it up in an Expo Router app

Take these steps in order; the Setup section below holds the code they put in the app.

The paths below follow the layered `src/` of
[ADR 0012](https://github.com/byarcadia-app/foundation/blob/main/docs/adr/0012-consumer-apps-lay-out-src-in-layers.md).
An app with a layout of its own keeps it: put each file where the app keeps that kind of file, and
never move one the app has.

1. Read the app first:
   - the root layout, `src/app/_layout.tsx` or `app/_layout.tsx`, its imports in order, its
     `ErrorBoundary` export, and a `Sentry.wrap` around its default export;
   - `package.json`, for `@byarcadia-app/error-reporting`, `@sentry/react-native` and
     `expo.install.exclude`;
   - `app.json` or `app.config.ts`, for the `@sentry/react-native/expo` plugin, and
     `metro.config.js`, for `getSentryExpoConfig`;
   - each `Sentry.` call in the code, and each other Package's `onError`;
   - the `.env*` files, and `eas.json` when the app builds with EAS.
2. Install with pnpm, as the Install section below shows. Add the `expo.install.exclude` entry only
   on an Expo SDK whose Sentry pin lies outside the peer's range, as the Setup's table says.
   `@sentry/react-native` is a native module, so the development build needs a rebuild before it
   runs.
3. Call `Sentry.init(createSentryOptions(...))` at module scope, as the Setup does. A module's
   imports run before its own body, so a call in the root layout's body runs after the side effects
   of every module it imports. Put the call in its own module, `src/infra/error-reporting/sentry.ts`, and import
   that first in the root layout: a throw in a later import's side effects then finds Sentry ready.
4. Wrap nothing in `Sentry.wrap`; [No Sentry.wrap](#no-sentrywrap) says why. A wrap the app already
   has stays where it is: name it to the owner, with what it adds there, such as touch and rage-tap
   breadcrumbs, which reach Sentry only once the app lists `touch` or `ui.multiClick`, or the app
   start span, once it turns tracing on, and remove it only when the owner asks.
5. Declare the app's `Operation` union and create the reporter, in `src/infra/error-reporting/index.ts`,
   as [The Operation union](#the-operation-union) says.
6. Leave `keptBreadcrumbCategories` at `["expo.updates"]` unless the owner names another category,
   after a check that it carries nothing a person wrote or touched.
7. Ask the owner for the DSN, and the Sentry organization and project the config plugin uploads
   source maps to. Add the DSN to `.env.local` as `EXPO_PUBLIC_SENTRY_DSN=`, and the environment as
   `EXPO_PUBLIC_ENVIRONMENT=`, and the empty variables to `.env.example` when the app has one. An
   EAS build reads them from the EAS environment its build profile names in `eas.json`.
8. Report what fails out of sight, as [Turn errors into messages](#turn-errors-into-messages) says:
   each `catch` that recovers, each promise nobody awaits, each other Package's `onError`, and the
   root layout's `ErrorBoundary`, which `createErrorBoundary` builds as
   [createErrorBoundary](#createerrorboundary) shows. Add `"render"` to the `Operation` union, and
   hide the splash screen in `onReported`.
9. Run the app's type check, then the app: in development each report logs
   `[sentry] <operation>` with the cause. A Release build with a DSN sends it to Sentry.

<!-- README.md#install -->

## Install

```bash
pnpm add @byarcadia-app/error-reporting @sentry/react-native
```

<!-- /README.md#install -->

<!-- README.md#peers -->

## Peers

| peer dependency        | version |
| ---------------------- | ------- |
| `@sentry/react-native` | ^8.0.0  |
| `react`                | ^19.0.0 |

<!-- /README.md#peers -->

<!-- README.md#setup -->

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

<!-- /README.md#setup -->

## The Operation union

The union is the app's own list of what can fail, and each report's only tag. Keep it in
`src/infra/error-reporting/index.ts`, beside the reporter:

- Name an operation `<area>.<action>` in kebab case, such as `post.create`,
  `settings.export-journal` or `payments.purchase`. One name is one place in the app, so a Sentry
  search by tag finds it.
- Add the operation to the union first; TypeScript refuses `captureException` with a name the
  union lacks.
- An operation never carries a value: no id, no count, no text. The cause and its stack say the
  rest.
- The root layout's `ErrorBoundary`, an Expo Router export that renders in place of the layout,
  reports with an operation of its own, such as `render`.

<!-- README.md#createerrorreporter -->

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

<!-- /README.md#createerrorreporter -->

<!-- README.md#createerrorboundary -->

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

<!-- /README.md#createerrorboundary -->

<!-- README.md#createsentryoptions -->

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

<!-- /README.md#createsentryoptions -->

## What the scrub keeps

The scrub strips the three things The scrub above lists, and keeps the rest as the app and the SDK
set it: the rest of each message and exception value, the stack, every tag, `contexts`, `user`, and
the breadcrumbs of the listed categories. So what the app puts into an event reaches Sentry:

- An `Error` the app throws keeps its message. Never write what a person typed into one; name the
  failure, and let the operation say where.
- `Sentry.setTag`, `Sentry.setContext` and `Sentry.setUser` reach every later event. Set none of
  them with a person's text, a name or an email.
- Context passed as `extra`, such as `Sentry.captureException(error, { extra })`, never arrives. A
  report that needs to say more names a narrower operation.

## Turn errors into messages

`captureException` reports and shows nothing; the person sees only what the app renders. Decide per
failure:

- Report a failure the person cannot fix and the app recovers from: a write that failed, a native
  call that threw, a promise nobody awaits through `reportRejection`. Show the app's own message,
  from its i18n strings, when the person has something to do, such as retry.
- Show a failure the person can fix, such as being offline, without reporting it: it says nothing
  about the code.
- Report another Package's `onError` with the cause it carries, under an operation of the union:
  `@byarcadia-app/payments` reports `PURCHASE_FAILED` as
  `captureException(error.cause, { operation: "payments.purchase" })`.
- The root `ErrorBoundary`, built by `createErrorBoundary`, reports the render error, then renders
  the app's crash screen with a retry. It renders in place of the root layout, so no provider of the
  layout stands above it.
- Throw an `Error`, never another value, so the report keeps its message and stack.

The Package throws nothing of its own.

## Migrate between versions

The changelog is the migration guide, and it ships in the Package:
`node_modules/@byarcadia-app/error-reporting/CHANGELOG.md`.

1. Note the version the app has, from its `package.json` and lockfile.
2. Install the target version: `pnpm add @byarcadia-app/error-reporting@<version>`. While the
   Package is 0.x, each minor may break, and a caret range stays within one minor.
3. Read every changelog entry above the version the app had. Each one that opens with
   **Breaking:** shows its change as a diff, before and after: apply each one to the app.
4. An export marked `@deprecated` names its replacement in its doc comment, and goes away in a
   later minor. Replace each use; `typescript/no-deprecated` in the app's lint lists them.
5. A version that moves the `@sentry/react-native` peer to a new major says so under **Breaking:**.
   Move Sentry with it, and keep the `expo.install.exclude` entry while the app's Expo SDK pins a
   range below the peer's.
6. Run the app's type check and tests, then the app.
