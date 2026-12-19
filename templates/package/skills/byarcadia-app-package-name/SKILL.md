---
name: byarcadia-app-package-name
description: "@byarcadia-app/package-name: what the Package does, in one line. Use when the app needs what the Package gives, or bumps @byarcadia-app/package-name to a version with breaking changes."
---

# @byarcadia-app/package-name

This skill ships inside the Package, so it describes the version installed in
`node_modules/@byarcadia-app/package-name`. Its Install, Peers, Setup and Errors sections are copied
from that version's README.

## When to reach for it

- Each thing the app does that the Package covers, and the export that covers it.

Call `<vendor-sdk>` directly for what the Package leaves to it.

## Set it up in an Expo Router app

Take these steps in order; the Setup section below holds the code they put in the app.

The paths below follow the layered `src/` of
[ADR 0012](https://github.com/byarcadia-app/foundation/blob/main/docs/adr/0012-consumer-apps-lay-out-src-in-layers.md).
An app with a layout of its own keeps it: put each file where the app keeps that kind of file, and
never move one the app has.

1. Read the app first: `package.json`, for `@byarcadia-app/package-name` and `<vendor-sdk>`, and the
   root layout, `src/app/_layout.tsx` or `app/_layout.tsx`.
2. Install with pnpm, as the Install section below shows.
3. Wire the Package, as the Setup section below shows.
4. Run the app's type check and tests, then the app.

<!-- README.md#install -->

## Install

```bash
pnpm add @byarcadia-app/package-name <vendor-sdk>
```

<!-- /README.md#install -->

<!-- README.md#peers -->

## Peers

| peer dependency | version   |
| --------------- | --------- |
| `<vendor-sdk>`  | `<range>` |

<!-- /README.md#peers -->

<!-- README.md#setup -->

## Setup

The app installs `<vendor-sdk>` and initializes it once, at its root. The Package takes the client
the app configures, or the options the app passes to its own init, and never calls the SDK's init
itself ([ADR 0007](https://github.com/byarcadia-app/foundation/blob/main/docs/adr/0007-the-consumer-app-owns-every-vendor-sdk.md)).

```ts
// src/app/_layout.tsx
import { example } from "@byarcadia-app/package-name";

example("hello");
```

<!-- /README.md#setup -->

## Topic files

- [`references/example.md`](references/example.md): open it when the app calls `example` or tests
  code that does.

<!-- README.md#errors -->

## Errors

The Package reports nothing and shows nothing. Each error it throws, or passes to the app's
`onError`, has a line here: whether the app reports it or shows it, and the message it shows.

<!-- /README.md#errors -->

## Migrate between versions

The changelog is the migration guide, and it ships in the Package:
`node_modules/@byarcadia-app/package-name/CHANGELOG.md`.

1. Note the version the app has, from its `package.json` and lockfile.
2. Install the target version: `pnpm add @byarcadia-app/package-name@<version>`. While the Package is
   0.x, each minor may break, and a caret range stays within one minor.
3. Read every changelog entry above the version the app had. Each one that opens with
   **Breaking:** shows its change as a diff, before and after: apply each one to the app.
4. An export marked `@deprecated` names its replacement in its doc comment, and goes away in a
   later minor. Replace each use; `typescript/no-deprecated` in the app's lint lists them.
5. Run the app's type check and tests, then the app.
