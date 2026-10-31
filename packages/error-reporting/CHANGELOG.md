# @byarcadia-app/error-reporting

## 0.1.0

### Minor Changes

- 152487c: First release. `createSentryOptions` builds the options for the app's own `Sentry.init` with
  privacy defaults: off in development and without a DSN, no screenshot, no view
  hierarchy, and a scrub that strips query params, `extra` and unlisted breadcrumbs.
  `createErrorReporter<Operation>()` returns `captureException` and `reportRejection`, typed by the
  app's own operations.
