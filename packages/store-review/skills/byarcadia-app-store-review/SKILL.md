---
name: byarcadia-app-store-review
description: "@byarcadia-app/store-review: the App Store and Google Play rating prompt, asked at most once in 122 days at a moment the app picks. Use when the app asks for a rating or review, picks the moment for the prompt, or bumps @byarcadia-app/store-review to a version with breaking changes."
---

# @byarcadia-app/store-review

This skill ships inside the Package, so it describes the version installed in
`node_modules/@byarcadia-app/store-review`. Its Install, Peers, Setup and Errors sections are copied
from that version's README.

## When to reach for it

- The app asks for a rating in the native prompt, `requestReview` of expo-store-review, after a
  moment that went well, such as a saved entry or a finished task.
- It wants the three showings iOS allows a year spread over the year, not spent on three days in
  a row.

Call expo-store-review directly for a write-review link in Settings, through `storeUrl()`: a
person opens it on purpose, and iOS does not limit it.

## Set it up in an Expo Router app

Take these steps in order; the Setup section below holds the code they put in the app.

The paths below follow the layered `src/` of
[ADR 0012](https://github.com/byarcadia-app/foundation/blob/main/docs/adr/0012-consumer-apps-lay-out-src-in-layers.md).
An app with a layout of its own keeps it: put each file where the app keeps that kind of file, and
never move one the app has.

1. Read the app first:
   - `package.json`, for `@byarcadia-app/store-review`, `@byarcadia-app/storage`,
     `@byarcadia-app/analytics` and `expo-store-review`;
   - the app's storage registry, and its analytics registry when it has one.
2. Install with pnpm, as the Install section below shows. `expo-store-review` is a native module, so
   the development build needs a rebuild before it runs.
3. Add an entry for the time of the last ask to the app's storage registry: a number or `null`,
   `null` by default.
4. Ask the owner which moments may ask: where the app calls the ask, and the rule `isEligible`
   returns there. Pick a moment that went well, not launch. Ask too whether a person must have
   opened the app on a few days first: that is `daysOpened`, with an array-of-strings entry in the
   storage registry and a `watchDaysOpened()` call at launch, as [Days opened](references/days-opened.md#days-opened) shows.
   When the days opened are the only rule, pass no `isEligible`.
5. Call `askForStoreReviewIfDue()` from the tap that ends that moment, then navigate. Pass
   `onError: captureException`, and with `@byarcadia-app/error-reporting` add the Package's five
   operations, as [Errors](#errors) lists them, to the app's list of operations.
6. Wire `onAsked` to the app's analytics. With `@byarcadia-app/analytics`, the app's registry
   declares the event, or its allowlist drops it.
7. Run the app's type check, then the app. The prompt never shows on TestFlight. To ask again in a
   development build, clear the stored time.

<!-- README.md#install -->

## Install

```bash
pnpm add @byarcadia-app/store-review
pnpm expo install expo-store-review
```

<!-- /README.md#install -->

<!-- README.md#peers -->

## Peers

| peer dependency | version |
| --------------- | ------- |
| `react-native`  | >= 0.88 |

<!-- /README.md#peers -->

<!-- README.md#setup -->

## Setup

The app installs expo-store-review and passes `isAvailableAsync` and `requestReview` in, so the
SDK's major follows the app's Expo SDK. It keeps the time of the last ask as an entry of the app's one
storage registry, in epoch milliseconds. With `@byarcadia-app/storage`:

```ts
// src/infra/storage/index.ts
export const { getStored, setStored } = createStorage(mmkv, {
  savedPostCount: { key: "@my-app/saved-post-count", schema: z.int().min(0), default: 0 },
  storeReviewAskedAt: {
    key: "@my-app/store-review-asked-at",
    schema: z.number().nullable(),
    default: null,
  },
});
```

```ts
// src/modules/store-review/index.ts
import { createStoreReview } from "@byarcadia-app/store-review";
import { isAvailableAsync, requestReview } from "expo-store-review";

import { track } from "@/infra/analytics";
import { getStored, setStored } from "@/infra/storage";

export const { askForStoreReviewIfDue } = createStoreReview({
  isAvailableAsync,
  requestReview,
  isEligible: () => getStored("savedPostCount") >= 3,
  storage: {
    read: () => getStored("storeReviewAskedAt"),
    write: (at) => {
      setStored("storeReviewAskedAt", at);
    },
  },
  onAsked: () => {
    track("store_review_requested");
  },
});
```

Call it from the tap that ends a good moment, then navigate. The prompt opens a second later, over
the next screen:

```tsx
const finish = () => {
  askForStoreReviewIfDue();
  router.replace("/");
};
```

<!-- /README.md#setup -->

## Topic files

- [`references/asking.md`](references/asking.md): open it when the app calls `createStoreReview` or `askForStoreReviewIfDue`, asks why the prompt did not show, or tests the ask.
- [`references/days-opened.md`](references/days-opened.md): open it when a person must have opened the app on a few days before the first ask.

<!-- README.md#errors -->

## Errors

`onError(cause, { operation })` has the shape of `error-reporting`'s `captureException`, so an app
passes one straight to the other. It hears five operations:

| operation       | what failed                 | the ask                     |
| --------------- | --------------------------- | --------------------------- |
| `isAvailable`   | `isAvailableAsync` rejected | not spent; next call asks   |
| `requestReview` | `requestReview` rejected    | not spent; next call asks   |
| `write`         | `storage.write` threw       | spent; `onAsked` still runs |
| `asked`         | `onAsked` threw             | spent                       |
| `daysOpened`    | `daysOpened.storage` threw  | no ask involved             |

- A rejection from the SDK is the platform's answer, so without `onError` it is dropped, never
  rethrown. Nothing showed, so the next call asks.
- A throw from `storage.write`, `onAsked` or `daysOpened.storage` is the app's own. Without `onError` it is rethrown on a
  later task, where React Native's global handler, and Sentry with it, receives it.

- A throw from `onError` itself is rethrown on a later task, and the ask carries on.
- A throw from `isEligible` or `storage.read` reaches the caller of `askForStoreReviewIfDue`.

In a release build React Native's global handler ends the app once Sentry has sent the event, so
pass `onError` in production: a failed write then reports instead of crashing.

<!-- /README.md#errors -->

## Migrate between versions

The changelog is the migration guide, and it ships in the Package:
`node_modules/@byarcadia-app/store-review/CHANGELOG.md`.

1. Note the version the app has, from its `package.json` and lockfile.
2. Install the target version: `pnpm add @byarcadia-app/store-review@<version>`. While the Package
   is 0.x, each minor may break, and a caret range stays within one minor.
3. Read every changelog entry above the version the app had. Each one that opens with
   **Breaking:** shows its change as a diff, before and after: apply each one to the app.
4. An export marked `@deprecated` names its replacement in its doc comment, and goes away in a
   later minor. Replace each use; `typescript/no-deprecated` in the app's lint lists them.
5. Run the app's type check and tests, then the app.

The README holds no export docs: what a link or a note places there, under an export's name, is in
the Topic file above that covers it.
