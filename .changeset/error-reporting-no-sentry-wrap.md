---
"@byarcadia-app/error-reporting": patch
---

The README and the agent skill say why the app does not wrap its root in `Sentry.wrap`: its touch boundary reads the labels and text of what was touched, the breadcrumb filter drops its `touch` breadcrumbs unless the app lists the category, its profiler serves tracing, which `createSentryOptions` does not turn on, and `createErrorBoundary` catches the render errors. The skill names a wrap the app already has to the owner and never removes it unasked. No API changes.
