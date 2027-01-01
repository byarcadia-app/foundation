---
name: byarcadia-app-error-reporting
description: "@byarcadia-app/error-reporting: Sentry error reporting that keeps what a person wrote off Sentry, each report tagged with an operation from the app's own list. Use when the app adds Sentry or error reporting; when it reports a caught error, a rejected promise or another Package's onError; when it adds an operation or a breadcrumb category; when it asks what an event carries to Sentry; or when it bumps @byarcadia-app/error-reporting to a version with breaking changes."
---

# @byarcadia-app/error-reporting

This skill ships inside the Package, so it describes the version installed in
`node_modules/@byarcadia-app/error-reporting`. Its Install, Peers, Setup and Errors sections are copied
from that version's README.

## When to reach for it

- The app reports its errors to Sentry, and never what a person wrote, the screen or the views on
  it.
- It tags each report with the operation that failed, from a fixed list, rather than a message.
- Its development build logs an error instead of reporting it.

Call `@sentry/react-native` directly for the rest of Sentry: its Expo config plugin and Metro
config, source maps, and any option `createSentryOptions` leaves unset. The app owns the
SDK, so every Sentry call stays in reach; `references/sentry-options.md` says what
each one sends.

A native crash skips the scrub: its message arrives as it is, with an id of the device.
`references/sentry-options.md` lists all it carries, for the app's privacy policy.

## Set it up in an Expo Router app

Take these steps in order; the Setup section below holds the code they put in the app.

The paths below follow the layered `src/` of
[ADR 0012](https://github.com/byarcadia-app/foundation/blob/main/docs/adr/0012-consumer-apps-lay-out-src-in-layers.md).
An app with a layout of its own keeps it: put each file where the app keeps that kind of file, and
never move one the app has.

1. Read the app first:
   - the root layout, `src/app/_layout.tsx` or `app/_layout.tsx`, its imports in order, its
     `ErrorBoundary` export, and a `Sentry.wrap` around its default export;
   - `package.json`, for `@byarcadia-app/error-reporting` and `@sentry/react-native`;
   - `app.json` or `app.config.ts`, for the `@sentry/react-native/expo` plugin, and
     `metro.config.js`, for `getSentryExpoConfig`;
   - each `Sentry.` call in the code, and each other Package's `onError`;
   - the `.env*` files, and `eas.json` when the app builds with EAS.
2. Install with pnpm, as the Install section below shows. `@sentry/react-native` is a native
   module, so the development build needs a rebuild before it runs.
3. Call `Sentry.init(createSentryOptions(...))` at module scope, as the Setup does. A module's
   imports run before its own body, so a call in the root layout's body runs after the side effects
   of every module it imports. Put the call in its own module, `src/infra/error-reporting/init.ts`, and import
   that first in the root layout: a throw in a later import's side effects then finds Sentry ready.
4. Wrap nothing in `Sentry.wrap`; [No Sentry.wrap](#no-sentrywrap) says why. A wrap the app already
   has stays where it is: name it to the owner, with what it adds there, such as touch and rage-tap
   breadcrumbs, which reach Sentry only once the app lists `touch` or `ui.multiClick`, or the app
   start span, once it turns tracing on, and remove it only when the owner asks.
5. Declare the app's `Operation` union and create the reporter, in `src/infra/error-reporting/reporter.ts`,
   as `references/reporting.md` says.
6. Leave `keptBreadcrumbCategories` at `["expo.updates"]` unless the owner names another category,
   after a check that it carries nothing a person wrote or touched.
7. Ask the owner for the DSN, and the Sentry organization and project the config plugin uploads
   source maps to. Add the DSN to `.env.local` as `EXPO_PUBLIC_SENTRY_DSN=`, and the environment as
   `EXPO_PUBLIC_ENVIRONMENT=`, and the empty variables to `.env.example` when the app has one. An
   EAS build reads them from the EAS environment its build profile names in `eas.json`.
8. Report what fails out of sight, as `references/reporting.md` says:
   each `catch` that recovers, each promise nobody awaits, each other Package's `onError`, and the
   root layout's `ErrorBoundary`, which `createErrorBoundary` builds as
   `references/crash-screen.md` shows. Add `"render"` to the `Operation` union, and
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

<!-- /README.md#setup -->

## Topic files

- [`references/sentry-options.md`](references/sentry-options.md): open it when the app changes `Sentry.init` or a breadcrumb category, or asks what an event or a native crash carries to Sentry.
- [`references/reporting.md`](references/reporting.md): open it when the app reports a caught error, a rejected promise or another Package's `onError`, or adds an operation.
- [`references/crash-screen.md`](references/crash-screen.md): open it when the app adds or changes its root `ErrorBoundary` or crash screen.
- [`references/testing.md`](references/testing.md): open it when the app tests code that reports an error.

<!-- README.md#errors -->

## Errors

The Package shows nothing. `captureException` and `reportRejection` send an error to Sentry tagged
with its operation. In development, `__DEV__`, they log
`[sentry] <operation>` with the cause and send nothing. An `Error` keeps its stack. Any other
thrown value is reported as an `Error` with the message `A thrown non-Error value`, without the
value, which may be a person's text. Its `code` follows when it is a fixed word or a whole number, as
in `A thrown non-Error value: ERR_NO_FILE` (`references/reporting.md`).

The Package throws nothing of its own.

<!-- /README.md#errors -->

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
   Move Sentry with it.
6. Run the app's type check and tests, then the app.

The README holds no export docs: what a link or a note places there, under an export's name, is in
the Topic file above that covers it.
