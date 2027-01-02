# @byarcadia-app/store-review

The App Store and Google Play rating prompt for Expo apps, asked at a moment the app picks while a
person is still new to the app: on day 2, 5 and 12 at the earliest. The app picks the moments, notes
its failures and keeps the last ask and the days it was opened in its own storage; `createStoreReview`
decides whether an ask is due and makes it a second later, unless the day saw a failure or the app's
rule turns false by then.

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

## Exports

| export              | what it does                       | docs                                                                          |
| ------------------- | ---------------------------------- | ----------------------------------------------------------------------------- |
| `createStoreReview` | Asks for a rating when one is due. | [Asking for a review](skills/byarcadia-app-store-review/references/asking.md) |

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

## Testing

The Package ships no `./testing` entry: it reaches the store only through the functions the app
passes in, so a test passes fakes of them. [Testing](skills/byarcadia-app-store-review/references/asking.md#testing) lists them.

## Agent skill

The Package ships its Package skill for the Consumer App's coding agent,
`skills/byarcadia-app-store-review/`, beside `CHANGELOG.md`. It covers the setup in an Expo Router app, the docs of each export, where to call the ask, and the migration between versions, for the version installed. Link it
into the app's `.agents/skills/` and `.claude/skills/` once:

```bash
pnpm dlx skills@1.10.0 sync -a claude-code -y
```

The link points into `node_modules`, so each later install of the Package brings its own skill.

## Source

The code comes from Grateful Me at
`7093192f`:
`src/modules/store-review/utils/ask.ts`, under its decisions `0077`, `0092` and `0095`. Grateful Me
keeps its own copy.

## License

MIT
