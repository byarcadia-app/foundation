---
name: byarcadia-app-store-review
description: "@byarcadia-app/store-review: the App Store and Google Play rating prompt, asked on day 2, 5 and 12 at the earliest, after a moment that went well. Use when the app asks for a rating or review, picks the moment for the prompt, asks how often it may ask, or bumps @byarcadia-app/store-review to a version with breaking changes."
---

# @byarcadia-app/store-review

This skill ships inside the Package, so it describes the version installed in
`node_modules/@byarcadia-app/store-review`. Its Install, Peers, Setup and Errors sections are copied
from that version's README.

## When to reach for it

- The app asks for a rating in the native prompt, `requestReview` of expo-store-review, after a
  moment that went well, such as a saved entry or a finished task.
- It wants the three showings iOS allows a year spent while the person still opens the app.

A "Rate" row in Settings opens `reviewUrl()` of `@byarcadia-app/ui`, the App Store's write-review
page: a person opens it on purpose, and iOS does not limit it.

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
3. Add three entries to the app's storage registry: the last ask, `null` by default, the days
   opened, `[]` by default, and the failure day, `null` by default.
4. Pick the moments by [The moment](references/asking.md#the-moment) and propose them to the owner:
   where the app calls the ask, and the rule `isEligible` returns there, if any. Keep
   `daysOpened.count` at 2 unless the owner wants to wait longer, and call `watchDaysOpened()` once
   in the root layout.
5. Call `askForStoreReviewIfDue()` from the tap that ends that moment, then navigate. Pass
   `onError: captureException`, and with `@byarcadia-app/error-reporting` add the Package's seven
   operations, as [Errors](#errors) lists them, to the app's list of operations.
6. Wire `onAsked` to the app's analytics. With `@byarcadia-app/analytics`, the app's registry
   declares the event, or its allowlist drops it.
7. Call `noteFailure()` where the app catches an error or shows the person a failure, as
   [The moment](references/asking.md#the-moment) says.
8. Run the app's type check, then the app. The prompt never shows on TestFlight. To ask again in a
   development build, clear the stored ask.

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
SDK's major follows the app's Expo SDK. It keeps the last ask, the days it was opened and the day of
its last failure as three entries of the app's one storage registry. With `@byarcadia-app/storage`:

```ts
// src/infra/storage/index.ts
export const { getStored, setStored } = createStorage(mmkv, {
  savedPostCount: { key: "@my-app/saved-post-count", schema: z.int().min(0), default: 0 },
  daysOpened: { key: "@my-app/days-opened", schema: z.array(z.string()), default: [] },
  failureDay: { key: "@my-app/failure-day", schema: z.string().nullable(), default: null },
  lastStoreReviewAsk: {
    key: "@my-app/last-store-review-ask",
    schema: z.object({ at: z.number(), count: z.int().min(1) }).nullable(),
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

export const { askForStoreReviewIfDue, noteFailure, watchDaysOpened } = createStoreReview({
  isAvailableAsync,
  requestReview,
  isEligible: () => getStored("savedPostCount") >= 3,
  daysOpened: {
    count: 2,
    storage: {
      read: () => getStored("daysOpened"),
      write: (days) => {
        setStored("daysOpened", [...days]);
      },
    },
  },
  failureDayStorage: {
    read: () => getStored("failureDay"),
    write: (day) => {
      setStored("failureDay", day);
    },
  },
  storage: {
    read: () => getStored("lastStoreReviewAsk"),
    write: (ask) => {
      setStored("lastStoreReviewAsk", ask);
    },
  },
  onAsked: () => {
    track("store_review_requested");
  },
});
```

Count the days the app is opened, once, in the root layout:

```tsx
useEffect(() => watchDaysOpened(), []);
```

Note a failure where the app catches one, so no ask opens for the rest of that day:

```ts
try {
  await savePost(post);
} catch (cause) {
  noteFailure();
  captureException(cause, { operation: "post.save" });
}
```

Ask from the tap that ends a good moment, then navigate. The prompt opens a second later, over
the next screen:

```tsx
const finish = () => {
  askForStoreReviewIfDue();
  router.replace("/");
};
```

<!-- /README.md#setup -->

## Topic files

- [`references/asking.md`](references/asking.md): open it when the app picks the moment to ask, calls `createStoreReview` or `askForStoreReviewIfDue`, asks why the prompt did not show, or tests the ask.
- [`references/days-opened.md`](references/days-opened.md): open it when the app wires `watchDaysOpened`, picks `count`, or asks which days count.

<!-- README.md#errors -->

## Errors

`onError(cause, { operation })` has the shape of `error-reporting`'s `captureException`, so an app
passes one straight to the other. It hears seven operations:

| operation       | what failed                          | the ask                     |
| --------------- | ------------------------------------ | --------------------------- |
| `isAvailable`   | `isAvailableAsync` rejected          | not spent; next call asks   |
| `requestReview` | `requestReview` rejected             | not spent; next call asks   |
| `write`         | `storage.write` threw                | spent; `onAsked` still runs |
| `asked`         | `onAsked` threw                      | spent                       |
| `daysOpened`    | recording a day threw                | not affected                |
| `isEligible`    | `isEligible` threw before the prompt | not spent; next call asks   |
| `failureDay`    | `failureDayStorage` threw            | not spent; no ask if unread |

- A rejection from the SDK is the platform's answer, so without `onError` it is dropped, never
  rethrown. Nothing showed, so the next call asks.
- A throw from `storage.write`, `onAsked`, `daysOpened.storage`, `failureDayStorage` or `isEligible`
  before the prompt is the app's own. Without `onError` it is rethrown on a later task, where React
  Native's global handler, and Sentry with it, receives it.
- A throw from `onError` itself is rethrown on a later task, and the ask carries on.
- A throw from `storage.read`, or from `isEligible` at the call, reaches the caller of
  `askForStoreReviewIfDue`.
- A `failureDayStorage.read` that throws counts as a failure day: nothing asks until it reads.
- An app that calls `noteFailure()` from the reporter it passes as `onError` also holds the asks for
  the rest of the day after the Package's own failures.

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
