# @byarcadia-app/error-reporting

## 0.5.2

### Patch Changes

- 2831651: The samples of the Package skills use the small helpers the Starter holds over an app's reads and writes: `useWrite` in `src/db/hooks/`, `useReportedError` in `src/infra/error-reporting/` and `readsAsOne` in `src/infra/query-client/`. Each sample also says how an app without them writes its own.

  Nothing breaks, and an app changes nothing.

## 0.5.1

### Patch Changes

- b29b22b: The README and the Package skill agree with an app made from the Starter, so a sample pasted into one passes its lint and its folder test. The setup of payments wires RevenueCat in `src/infra/payments/`, the setup of error-reporting starts Sentry in `src/infra/error-reporting/init.ts`, and the samples read keys from `src/config/env.ts`. `@/localization` exports the instance as `i18n`. Deleting all data is one deletion, of `@byarcadia-app/storage`: the wipe of the database is a step of it, and it keeps the analytics switch. The database's error screen shows the app's own words.

  Nothing breaks, and an app changes nothing.

## 0.5.0

### Minor Changes

- 0803f69: A native crash report carries less of what the app did not mean to send. It never passes `beforeSend`, so `createSentryOptions` keeps these off the native SDK itself: `extra`, the breadcrumbs whose category is not listed, and the breadcrumbs the native SDK records by itself, such as the title of each screen on iOS. The message of the crash and an id of the device still arrive: the Topic file `references/sentry-options.md` lists all a native crash carries, for the app's privacy policy.

  A JavaScript error no longer carries `app.device_app_hash` or `device.id`, which iOS and Android add and which stay the same from report to report. A development build no longer starts the native SDK, as Android's sends a native crash even with `enabled: false`.

  Nothing breaks: no export or type changes, and an app that passes the options as they are and lists only `expo.updates` changes nothing. Three setups need a look:

  - A native breadcrumb category in `keptBreadcrumbCategories`, such as `app.lifecycle` or `device.event`, stops arriving. An app that needs it sets that native option to `true` after the spread; the Topic file names each one.
  - An app that sets its own `integrations` after the spread replaces the new `NativeScope` integration too: move them to `Sentry.addIntegration`, after `Sentry.init`.
  - An app that sets `enabled: true` after the spread to report from development also sets `enableNative: true`.

## 0.4.1

### Patch Changes

- f85cf12: An iOS app with a DSN starts. In 0.4.0 `createSentryOptions` sets `initialScope` to a function, which `@sentry/react-native` below 8.30.0 hands to the native SDK, and iOS crashes on it at every launch. The shared user comes from an integration, `SharedUser`, in `integrations`, and the options set neither `initialScope` nor `onReady`. A development build, where the SDK is off, sets no shared user.

  No export changes. An app that sets its own `integrations` after the spread replaces the shared user: move them to `Sentry.addIntegration`, after `Sentry.init`.

## 0.4.0

### Minor Changes

- ea9a52d: A report carries no id of the install. The Sentry SDK adds a random one it keeps to every event with no user, so `createSentryOptions` sets one user, `app`, for every install, through `initialScope` and `onReady`. An app that passes its own `initialScope` or `onReady` after the spread replaces that.

  Sessions are off: `enableAutoSessionTracking` is `false`, so only errors leave the device. Sentry stops showing the crash-free rate, and counts one affected user for each issue. An app that wants the sessions back sets the option after the spread, and says so in its privacy policy.

## 0.3.8

### Patch Changes

- 6698ceb: `createSentryOptions` replaces a name that a message quotes with no path by `<file>`, as in Cocoa's
  `You don’t have permission to save the file “<file>” in the folder “<file>”.` It goes by curly and angled quote marks, so
  any other text in them becomes `<file>` too. A file name in a path is taken whole when it holds an apostrophe inside a
  word. Some languages, such as Dutch and Arabic, write a name in straight quotes or in none, and it still reaches
  Sentry: the Topic file `references/sentry-options.md` lists each case. Nothing breaks: no export changes.
- 6698ceb: `captureException` and `reportRejection` keep the `code` of a thrown value that is no `Error` when it is a fixed word or a
  whole number, so the report says `A thrown non-Error value: ERR_NO_FILE`. The rest of the value stays on the device.
  Nothing breaks: a value with no such code is reported as `A thrown non-Error value`.

## 0.3.7

### Patch Changes

- 76de4b8: `createSentryOptions` keeps the last segment of a file path out of every exception value and the event
  message it sends, the linked causes included. A native file error quotes the path, and an app's file name can carry
  what a person wrote; the directories stay and the file name becomes `<file>`.

## 0.3.6

### Patch Changes

- 8980a15: Each export is documented in a Topic file of the Package skill, under
  `skills/byarcadia-app-error-reporting/references/`. The README holds no export docs: it is the entry page, and
  its Exports table links each export to its Topic file.

## 0.3.5

### Patch Changes

- 1e4d86e: The npm page links to the repository's issues, where a bug or a change is reported. The release carries npm provenance: the registry shows the commit and the workflow run it was built from.

## 0.3.4

### Patch Changes

- c0a287c: The Package skill's description leads with its trigger. The skill and README say that a Package's `onError` goes straight to `captureException` under the Package's bare operation name, and that `<area>.<action>` names the app's own operations. They drop the Expo SDK 57 branch: SDK 58 is the oldest supported, and its Sentry pin needs no `expo.install.exclude` entry.

## 0.3.3

### Patch Changes

- 2d9b932: The README's Agent skill section runs `pnpm dlx skills@1.10.0 sync -a claude-code -y`, the current `skills sync`, in place of `skills@1.7.4 experimental_sync`.

## 0.3.2

### Patch Changes

- 07dfbde: The README and the agent skill say why the app does not wrap its root in `Sentry.wrap`, and the skill names a wrap the app already has to the owner rather than remove it. No API changes.

## 0.3.1

### Patch Changes

- 2a02e71: The README and the agent skill show their examples in the Layers of a Consumer App's `src/` (ADR 0012): the Sentry init is a file of its own, `src/infra/error-reporting/sentry.ts`, which the root layout imports first, and the reporter and the crash screen live in `src/infra/error-reporting/`. The skill keeps the layout an app already has and never moves its files. No API changes.

## 0.3.0

### Minor Changes

- 5b82050: **Breaking:** a throw from `captureException` or from `onReported` in the error boundary is rethrown on a later task, where React Native's global handler, and Sentry with it, receives it. In a release build an uncaught error ends the app, so a throwing `onReported` now crashes where it ran on. The crash screen still draws, and `onReported` runs also when `captureException` throws, so the app hides its splash screen whether or not Sentry works.

## 0.2.0

### Minor Changes

- e37d739: Add `createErrorBoundary({ reporter, renderError, onReported })`, the root layout's `ErrorBoundary`. It reports the render error once under the operation `render`, draws the app's `renderError({ error, retry })` and reports a rejected `retry`. `onReported` runs after the report: the app hides its splash screen there. The Package draws no UI of its own. `ErrorBoundaryProps`, `ErrorBoundaryConfig` and `RenderErrorProps` type it.

  The Package now imports `react`, so `react` `^19.0.0` is a peer dependency.

  ```tsx
  // app/_layout.tsx
  export const ErrorBoundary = createErrorBoundary({
    reporter: { captureException, reportRejection },
    renderError: ({ error, retry }) => <CrashScreen error={error} onRetry={retry} />,
    onReported: () => {
      void SplashScreen.hideAsync();
    },
  });
  ```

## 0.1.2

### Patch Changes

- 064c2e1: The tarball ships an agent skill, `skills/byarcadia-app-error-reporting/`, and `CHANGELOG.md`. The
  skill tells a Consumer App's coding agent how to set the Package up in an Expo Router app, how to
  name the app's operations, what the scrub keeps, which errors to report and which to show, and how
  to migrate between versions. `pnpm dlx skills@1.7.4 experimental_sync` links it into the app's agent
  skills.

## 0.1.1

### Patch Changes

- 6fa745d: The setup in the README has the app list `@sentry/react-native` under `expo.install.exclude`, so
  Expo's version check leaves Sentry 8 alone while the app's Expo SDK pins a lower major.

## 0.1.0

### Minor Changes

- 152487c: First release. `createSentryOptions` builds the options for the app's own `Sentry.init` with
  privacy defaults: off in development and without a DSN, no screenshot, no view
  hierarchy, and a scrub that strips query params, `extra` and unlisted breadcrumbs.
  `createErrorReporter<Operation>()` returns `captureException` and `reportRejection`, typed by the
  app's own operations.
