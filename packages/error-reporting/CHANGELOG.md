# @byarcadia-app/error-reporting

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
