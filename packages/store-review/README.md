# @byarcadia-app/store-review

The App Store and Google Play rating prompt for Expo apps, asked at a moment the app picks and at
most three times a year. The app says which moments may ask and keeps the time of the last ask in
its own storage; `createStoreReview` decides whether an ask is due and makes it a second later.

## Install

```bash
pnpm add @byarcadia-app/store-review
pnpm expo install expo-store-review
```

## Peers

| peer dependency | version |
| --------------- | ------- |
| `react-native`  | >= 0.88 |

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

## createStoreReview

`createStoreReview(config)` returns `{ askForStoreReviewIfDue }`:

| field              | type                                       |                                                                                                                 |
| ------------------ | ------------------------------------------ | --------------------------------------------------------------------------------------------------------------- |
| `isAvailableAsync` | `() => Promise<boolean>`                   | `isAvailableAsync` from expo-store-review                                                                       |
| `requestReview`    | `() => Promise<void>`                      | `requestReview` from expo-store-review                                                                          |
| `isEligible`       | `() => boolean`                            | the app's own rule for whether the moment may ask at all                                                        |
| `storage`          | `{ read, write }`                          | the time of the last ask, in epoch milliseconds: `read(): number \| null`, `null` for none; `write(at: number)` |
| `onAsked`          | `() => void`, optional                     | called once an ask is spent                                                                                     |
| `onError`          | `(cause, { operation }) => void`, optional | called with each failure, under its operation; pass it in production                                            |

- `isEligible` holds what only the app knows: a count of saved moments, a later day than another
  one-time sheet, a Premium state. The Package adds the 122 days between asks.
- The Package keeps no key of its own. To make the next call ask in a development build, clear the
  stored time and make `isEligible()` true.
- `onAsked` is the Package's one event: the app tracks it under a name its own registry declares.

## When it asks

`askForStoreReviewIfDue()` decides at the call and asks a second later:

- An ask is due when `isEligible()` is true and no ask went out in the last 122 days. iOS shows the
  prompt at most three times in 365 days and ignores every call past that; 3 × 122 = 366, so the
  three showings spread over the year.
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

## Errors

`onError(cause, { operation })` has the shape of `error-reporting`'s `captureException`, so an app
passes one straight to the other. It hears four operations:

| operation       | what failed                 | the ask                     |
| --------------- | --------------------------- | --------------------------- |
| `isAvailable`   | `isAvailableAsync` rejected | not spent; next call asks   |
| `requestReview` | `requestReview` rejected    | not spent; next call asks   |
| `write`         | `storage.write` threw       | spent; `onAsked` still runs |
| `asked`         | `onAsked` threw             | spent                       |

- A rejection from the SDK is the platform's answer, so without `onError` it is dropped, never
  rethrown. Nothing showed, so the next call asks.
- A throw from `storage.write` or `onAsked` is the app's own. Without `onError` it is rethrown on a
  later task, where React Native's global handler, and Sentry with it, receives it.
- Once `requestReview` returns, the ask is spent whatever the storage does: the Package keeps the
  time of the ask for the life of the factory, and an ask is due only when both it and the stored
  time are 122 days old.
- A throw from `onError` itself is rethrown on a later task, and the ask carries on.
- A throw from `isEligible` or `storage.read` reaches the caller of `askForStoreReviewIfDue`.

In a release build React Native's global handler ends the app once Sentry has sent the event, so
pass `onError` in production: a failed write then reports instead of crashing.

## Testing

The Package ships no `./testing` entry: it reaches the store only through the functions the app
passes in. In the app's tests, pass fakes for `isAvailableAsync`, `requestReview`, `isEligible` and
`storage`, and advance fake timers by the one-second delay before the ask.

## Agent skill

The Package ships its Package skill for the Consumer App's coding agent,
`skills/byarcadia-app-store-review/`, beside `CHANGELOG.md`. It covers the setup in an Expo Router
app, where to call the ask, and the migration between versions, for the version installed. Link it
into the app's `.agents/skills/` and `.claude/skills/` once:

```bash
pnpm dlx skills@1.10.0 sync -a claude-code -y
```

The link points into `node_modules`, so each later install of the Package brings its own skill.

## Source

The code comes from Grateful Me at
[`7093192f`](https://github.com/byarcadia-app/grateful-me-app-v2/commit/7093192f12926283e78363b0402012cf8720e13a):
`src/modules/store-review/utils/ask.ts`, under its decisions `0077`, `0092` and `0095`. Grateful Me
keeps its own copy.

## License

MIT
