# Example

Part of the `byarcadia-app-package-name` skill. Read it to do one task of the app, named here, with
the exports below.

## example

`example(value)` returns `value`. A section per export, or per group of exports, says what each one
takes and returns, and the cases a caller meets.

```ts
// src/modules/greeting/greeting.ts
import { example } from "@byarcadia-app/package-name";

export const greeting = example("hello");
```

## Testing

`example` calls no native module, so the app's tests call it as it is. A Package with a fake shows
here how the app's tests use it.
