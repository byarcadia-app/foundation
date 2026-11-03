# @byarcadia-app/package-name

What the Package does for an Expo app, in one paragraph: the vendor SDK it builds on, what the app
passes in, and what it gets back.

The code comes from Grateful Me at
[`7093192f`](https://github.com/byarcadia-app/grateful-me-app-v2/commit/7093192f12926283e78363b0402012cf8720e13a):
`<each file it is read from>`. Grateful Me keeps its own copy.

## Setup

The app installs `<vendor-sdk>` and initializes it once, at its root. The Package takes the client
the app configures, or the options the app passes to its own init, and never calls the SDK's init
itself ([ADR 0007](../../docs/adr/0007-the-consumer-app-owns-every-vendor-sdk.md)).

```bash
pnpm add @byarcadia-app/package-name <vendor-sdk>
```

```ts
// app/_layout.tsx
import { example } from "@byarcadia-app/package-name";

example("hello");
```

| peer dependency | version   |
| --------------- | --------- |
| `<vendor-sdk>`  | `<range>` |

The Package ships ESM with type declarations. An app with a release-age gate lists
`@byarcadia-app/*` under `minimumReleaseAgeExclude` in its `pnpm-workspace.yaml`: one owner
publishes every byArcadia Package, and a fix to one releases the Packages that depend on it the same
day.

## example

`example(value)` returns `value`. A section per export, or per group of exports, says what each one
takes and returns, and the cases a caller meets.

## Errors

The Package reports nothing and shows nothing. Each error it throws, or passes to the app's
`onError`, has a line here: whether the app reports it or shows it, and the message it shows.

## License

MIT
