# @byarcadia-app/error-reporting

[Sentry](https://sentry.io/) error reporting for Expo apps that sends errors, never what a person
wrote and never the screen; the one exception is the [message of a native crash][options], which no
JavaScript can scrub. `createSentryOptions` builds the options for the app's own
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
// src/infra/error-reporting/init.ts
import { createSentryOptions } from "@byarcadia-app/error-reporting";
import * as Sentry from "@sentry/react-native";

import { env } from "@/config";

Sentry.init(
  createSentryOptions({
    dsn: env.sentryDsn,
    environment: env.environment ?? "unknown",
    keptBreadcrumbCategories: ["expo.updates"],
  }),
);
```

`env` is the app's own: `src/config/env.ts` alone reads `process.env`, here `EXPO_PUBLIC_SENTRY_DSN`
and `EXPO_PUBLIC_ENVIRONMENT`.

The root layout imports it first, so a throw in a later import's side effects finds Sentry ready:

```tsx
// src/app/_layout.tsx
import "@/infra/error-reporting/init";
```

Create the reporter once, typed by the app's own list of operations:

```ts
// src/infra/error-reporting/reporter.ts
import { createErrorReporter } from "@byarcadia-app/error-reporting";

// "purchase" is the bare name a Package gives its own operation, such as payments'.
type Operation = "post.create" | "purchase" | "render" | "settings.export-data" | "widget.update";

export const { captureException, reportRejection } = createErrorReporter<Operation>();
```

```ts
// src/infra/error-reporting/index.ts
export { ErrorBoundary } from "./error-boundary";
export { captureException, reportRejection } from "./reporter";
```

```ts
try {
  await createPost(text);
} catch (cause) {
  captureException(cause, { operation: "post.create" });
}

void updateWidget().catch(reportRejection("widget.update"));
```

SDK 58, the oldest Expo SDK the Packages support, pins `@sentry/react-native` to `~8.28.0`, inside
the peer's `^8.0.0`, so Expo's version check needs no `expo.install.exclude` entry.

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

`createErrorBoundary` catches the render errors, as
`references/crash-screen.md` shows.

## Exports

<!-- oxfmt-ignore -->
| export | what it does | docs |
| --- | --- | --- |
| `createSentryOptions` | Builds the options of the app's `Sentry.init`, with the scrub. | [options] |
| `createErrorReporter` | Reports an error tagged with one of the app's operations. | [report] |
| `createErrorBoundary` | Builds the root layout's `ErrorBoundary`. | [crash] |

[options]: skills/byarcadia-app-error-reporting/references/sentry-options.md
[report]: skills/byarcadia-app-error-reporting/references/reporting.md
[crash]: skills/byarcadia-app-error-reporting/references/crash-screen.md
[testing]: skills/byarcadia-app-error-reporting/references/testing.md

## Errors

The Package shows nothing. `captureException` and `reportRejection` send an error to Sentry tagged
with its operation. In development, `__DEV__`, they log
`[sentry] <operation>` with the cause and send nothing. An `Error` keeps its stack. Any other
thrown value is reported as an `Error` with the message `A thrown non-Error value`, without the
value, which may be a person's text. Its `code` follows when it is a fixed word or a whole number, as
in `A thrown non-Error value: ERR_NO_FILE` (`references/reporting.md`).

The Package throws nothing of its own.

## Testing

The Package ships no `./testing` entry: a test replaces `@sentry/react-native` with a fake of its own.
[Testing][testing] says what such a test sets.

## Agent skill

The Package ships its Package skill for the Consumer App's coding agent,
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
`7093192f`:
`src/utils/capture-exception.ts`, `src/utils/sentry-scrub.ts` and the options in
`src/utils/sentry.ts`. The boundary comes from `src/shared-components/crash-screen.tsx` at
`2776e74`, without its copy
and its look. Grateful Me keeps its own copy.

## License

MIT
