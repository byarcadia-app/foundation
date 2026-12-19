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

## Exports

| export    | what it does                | docs                                                               |
| --------- | --------------------------- | ------------------------------------------------------------------ |
| `example` | Returns the value it takes. | [Example](skills/byarcadia-app-package-name/references/example.md) |

## Errors

The Package reports nothing and shows nothing. Each error it throws, or passes to the app's
`onError`, has a line here: whether the app reports it or shows it, and the message it shows.

## Testing

What the app's tests use: the `./testing` entry, or a fake of their own.
[Testing](skills/byarcadia-app-package-name/references/example.md#testing) shows it.

## Agent skill

The Package ships a Package skill for the Consumer App's coding agent,
`skills/byarcadia-app-package-name/`, beside `CHANGELOG.md`. It covers the setup in an Expo Router
app, the docs of each export, the errors, and the migration between versions, for the version
installed. Link it into the app's `.agents/skills/` and `.claude/skills/` once:

```bash
pnpm dlx skills@1.10.0 sync -a claude-code -y
```

The link points into `node_modules`, so each later install of the Package brings its own skill.

## Source

The code comes from Daylight Arc at
`<commit>`: `<each file it is
read from>`. Daylight Arc installs the Package in place of its copy.

## License

MIT
