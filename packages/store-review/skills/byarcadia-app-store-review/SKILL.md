---
name: byarcadia-app-store-review
description: "@byarcadia-app/store-review: the App Store and Google Play rating prompt, asked at most once in 122 days at a moment the app picks. Use when the app asks for a rating or review, picks the moment for the prompt, or bumps @byarcadia-app/store-review to a version with breaking changes."
---

# @byarcadia-app/store-review

This skill ships inside the Package, so it describes the version installed in
`node_modules/@byarcadia-app/store-review`. Its README sections below are copied from that
version's README.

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
   storage registry and a `watchDaysOpened()` call at launch, as [Days opened](#days-opened) shows.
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

<!-- README.md#createstorereview -->

## createStoreReview

`createStoreReview(config)` returns `{ askForStoreReviewIfDue, watchDaysOpened }`:

| field              | type                                       |                                                                                                                 |
| ------------------ | ------------------------------------------ | --------------------------------------------------------------------------------------------------------------- |
| `isAvailableAsync` | `() => Promise<boolean>`                   | `isAvailableAsync` from expo-store-review                                                                       |
| `requestReview`    | `() => Promise<void>`                      | `requestReview` from expo-store-review                                                                          |
| `isEligible`       | `() => boolean`, optional                  | the app's own rule for whether the moment may ask at all; without it, every moment may                          |
| `storage`          | `{ read, write }`                          | the time of the last ask, in epoch milliseconds: `read(): number \| null`, `null` for none; `write(at: number)` |
| `daysOpened`       | `{ count, storage }`, optional             | the distinct days the app must have been opened before the first ask; see [Days opened](#days-opened)           |
| `onAsked`          | `() => void`, optional                     | called once an ask is spent                                                                                     |
| `onError`          | `(cause, { operation }) => void`, optional | called with each failure, under its operation; pass it in production                                            |

- `isEligible` holds what only the app knows: a count of saved moments, a later day than another
  one-time sheet, a Premium state. The Package adds the 122 days between asks.
- An app whose only rule is `daysOpened` passes no `isEligible`: the ask then waits only on the
  days opened and the 122 days between asks.
- The Package keeps no key of its own. To make the next call ask in a development build, clear the
  stored time, and make `isEligible()` true when the app passes it.
- `onAsked` is the Package's one event: the app tracks it under a name its own registry declares.

<!-- /README.md#createstorereview -->

<!-- README.md#days-opened -->

## Days opened

An app that wants a person to have opened it on a few days before the first ask passes `daysOpened`:

```ts
export const { askForStoreReviewIfDue, watchDaysOpened } = createStoreReview({
  // ...
  daysOpened: {
    count: 3,
    storage: {
      read: () => getStored("daysOpened"),
      write: (days) => {
        setStored("daysOpened", [...days]);
      },
    },
  },
});
```

```tsx
// the root layout
useEffect(() => watchDaysOpened(), []);
```

- `storage` has the shape of the last-ask `storage`: `read(): readonly string[]`, an empty list for
  none, and `write(days: readonly string[])`. The app keeps it as an entry of its storage registry,
  an array of strings, `[]` by default.
- `watchDaysOpened()` counts today now and at every return to the foreground, and returns its
  unsubscribe. Call it once, at launch. Without `daysOpened` it records nothing.
- A day is the device's calendar day, `YYYY-MM-DD`, and counts once. The list stops growing at
  `count`, so storage holds at most that many keys.
- An ask is due only once the list holds `count` days. The Package checks it before `isEligible`,
  when the app passes one, then adds the 122 days between asks.
- A throw from `daysOpened.storage` while it records a day goes to `onError` as `daysOpened`, or
  without `onError` is rethrown on a later task. A throw from `storage.read` at an ask reaches the
  caller of `askForStoreReviewIfDue`.

<!-- /README.md#days-opened -->

<!-- README.md#when-it-asks -->

## When it asks

`askForStoreReviewIfDue()` decides at the call and asks a second later:

- An ask is due when the days opened reach `daysOpened.count` and `isEligible()` is true, each
  only when the app passes it, and no ask went out in the last 122 days. iOS shows the prompt at
  most three times in 365 days and ignores every call past that; 3 × 122 = 366, so the three
  showings spread over the year.
- The prompt follows 1 s after the call, never inside it. StoreKit says not to ask in response to
  a button tap, and Expo not to ask from a button or while the person navigates.
- Whether it is due is read at the call, so a moment that stops being eligible within the second
  still asks.
- At that second it asks only while `AppState.currentState` is `active` and `isAvailableAsync()`
  resolves `true`: never on TestFlight, nor on Android without the Play Store.
- An ask is spent once `requestReview` returns: the Package keeps the time of the call for the life
  of the factory, writes it through `storage.write`, then calls `onAsked`. iOS never says whether
  the prompt showed. The next call finds the ask spent, whether or not the write went through.
- An ask skipped at that second, or a `requestReview` or `isAvailableAsync` that rejects, spends
  nothing, and the next call asks again. iOS throws without a foreground scene, Android when Play's
  review flow fails.
- One ask waits at a time, so a double tap asks once.

<!-- /README.md#when-it-asks -->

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
- Once `requestReview` returns, the ask is spent whatever the storage does: the Package keeps the
  time of the ask for the life of the factory, and an ask is due only when both it and the stored
  time are 122 days old.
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
