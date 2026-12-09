# @byarcadia-app/package-name

What the Package does for an Expo app, in one paragraph: the vendor SDK it builds on, what the app
passes in, and what it gets back.

## Install

```bash
pnpm add @byarcadia-app/package-name <vendor-sdk>
```

## Peers

| peer dependency | version   |
| --------------- | --------- |
| `<vendor-sdk>`  | `<range>` |

## Setup

The app installs `<vendor-sdk>` and initializes it once, at its root. The Package takes the client
the app configures, or the options the app passes to its own init, and never calls the SDK's init
itself ([ADR 0007](https://github.com/byarcadia-app/foundation/blob/main/docs/adr/0007-the-consumer-app-owns-every-vendor-sdk.md)).

```ts
// src/app/_layout.tsx
import { example } from "@byarcadia-app/package-name";

example("hello");
```

## example

`example(value)` returns `value`. A section per export, or per group of exports, says what each one
takes and returns, and the cases a caller meets.

## Errors

The Package reports nothing and shows nothing. Each error it throws, or passes to the app's
`onError`, has a line here: whether the app reports it or shows it, and the message it shows.

## Testing

Which fakes the app's tests pass in, or the `./testing` entry that ships them, and what each one
holds.

## Agent skill

The Package ships a Package skill for the Consumer App's coding agent,
`skills/byarcadia-app-package-name/`, beside `CHANGELOG.md`. It covers the setup in an Expo Router
app, the errors, and the migration between versions, for the version installed.

## Source

The code comes from Daylight Arc at
[`<commit>`](https://github.com/byarcadia-app/daylight-arc-app/commit/<commit>): `<each file it is
read from>`. Daylight Arc installs the Package in place of its copy.

## License

MIT
