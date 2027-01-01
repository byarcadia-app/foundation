# Reporting errors

Part of the `byarcadia-app-error-reporting` skill. Read it to report a failure, add an operation, or decide between a report and a message.

## createErrorReporter

`createErrorReporter<Operation>()` returns an `ErrorReporter<Operation>`:

| function                                 | what it does                                                     |
| ---------------------------------------- | ---------------------------------------------------------------- |
| `captureException(cause, { operation })` | reports `cause` to Sentry with the tag `operation`               |
| `reportRejection(operation)`             | returns a `.catch` handler that calls `captureException` with it |

- An operation is a tag, never a message: a fixed list cannot carry what a person wrote.
- What it sends of a thrown value, and what it does in development, is in
  [Errors](../SKILL.md#errors).
- A native library may reject with a plain `{ message, code }`, which is no `Error`. The report keeps
  the `code` when it is a string of capital letters and underscores that opens with a letter, such as
  `ERR_NO_FILE`, or a whole number, such as `257` or `-1009`. Any other code stays on the device, a
  string with a digit such as `"E2BIG"` or `"257"` included, and so does the `message`.
- In development it logs with `console.log`: `console.error` and `console.warn` would raise LogBox
  over the screen.

## The Operation union

The union is the app's own list of what can fail, and each report's only tag. Keep it in
`src/infra/error-reporting/index.ts`, beside the reporter:

- Name each operation of the app's own `<area>.<action>`, in kebab case, such as `post.create`
  or `settings.export-data`. One name is one place in the app, so a Sentry search by tag finds it.
- List a Package's operations by the Package's own bare names, such as `"purchase"` and
  `"restore"` of `@byarcadia-app/payments`. Its `onError(cause, { operation })` goes straight to
  `captureException` ([ADR 0007](https://github.com/byarcadia-app/foundation/blob/main/docs/adr/0007-the-consumer-app-owns-every-vendor-sdk.md)), so a report carries the name the Package gave it. Each
  Package's Errors section lists its operations.
- Add the operation to the union first; TypeScript refuses `captureException` with a name the
  union lacks.
- An operation never carries a value: no id, no count, no text. The cause and its stack say the
  rest.
- The root layout's `ErrorBoundary`, an Expo Router export that renders in place of the layout,
  reports with an operation of its own, such as `render`.

## A failed read

A read that fails is reported once for each new error, under an operation of the app's list, such as
`remarks.read`. The Starter holds `useReportedError(error, operation)` in
`src/infra/error-reporting/`, over its own `captureException`: the Package has no hook.

```tsx
// src/modules/remarks/remarks-list.tsx
import { useReportedError } from "@/infra/error-reporting";

const remarks = useRemarks(search);
useReportedError(remarks.error, "remarks.read");
```

- A query holds one `Error` until it reads again, and a new failure is a new `Error`. The hook
  reports each `Error` once, however often the screen renders or how many places pass it.
- Several reads each get their own call and their own operation, so a search by tag finds the read.
- An app without the hook reports from an effect of its own, and takes care that a render does not
  report the same error again:

```ts
useEffect(() => {
  if (error !== null) {
    captureException(error, { operation: "remarks.read" });
  }
}, [error]);
```

## Turn errors into messages

`captureException` reports and shows nothing; the person sees only what the app renders. Decide per
failure:

- Report a failure the person cannot fix and the app recovers from: a write that failed, a native
  call that threw, a promise nobody awaits through `reportRejection`. Show the app's own message,
  from its i18n strings, when the person has something to do, such as retry.
- Show a failure the person can fix, such as being offline, without reporting it: it says nothing
  about the code.
- Pass another Package's `onError` straight to `captureException`, as
  [ADR 0007](https://github.com/byarcadia-app/foundation/blob/main/docs/adr/0007-the-consumer-app-owns-every-vendor-sdk.md) says: `onError: captureException`. The report carries the cause and the
  Package's bare operation, such as `"purchase"`, which the app's `Operation` union lists.
- The root `ErrorBoundary`, built by `createErrorBoundary`, reports the render error, then renders
  the app's crash screen with a retry. It renders in place of the root layout, so no provider of the
  layout stands above it.
- Throw an `Error`, never another value, so the report keeps its message and stack. Never put
  what a person typed in the `code` of a thrown value.
