# @byarcadia-app/store-review

## 0.7.0

### Minor Changes

- 22d70f6: **Breaking:** `StoreReviewOperation` gains `"isEligible"`, for a throw from `isEligible` right before the prompt, and `"failureDay"`, for a throw from `failureDayStorage` (both below). An app that types its own reporter over the operations, or maps each one, adds them:

  ```diff
  - type Operation = "isAvailable" | "requestReview" | "write" | "asked" | "daysOpened";
  + type Operation = "isAvailable" | "requestReview" | "write" | "asked" | "daysOpened" | "isEligible" | "failureDay";
  ```

  No ask opens on a day something failed: `createStoreReview` also returns `noteFailure()`, which records the device's local day, and the next day may ask. Pass `failureDayStorage`, a `{ read, write }` over a `YYYY-MM-DD` key or `null`, and a relaunch on the same day still does not ask; without it the day lives in memory. `FailureDayStorage` is exported.

  Right before the prompt opens, the Package checks the failure day and `isEligible` again, so what starts within the second's delay no longer meets the prompt. A "no" there spends no ask, writes nothing and skips `onAsked`, and the next good moment asks. An app that calls its own rule inside `isAvailableAsync` for this can drop that call.

## 0.6.0

### Minor Changes

- 208295a: **Breaking:** the asks come early in a person's use of the app: the second 3 days after the first, the third 7 days later, then every 30 days, in place of 122 days apart. Each ask waits for `daysOpened.count` new days opened since the last one, so with a count of 2 the earliest asks fall on day 2, 5 and 12. iOS still shows at most three prompts in 365 days.

  - `daysOpened` is required. Add its storage entry and call `watchDaysOpened()` once in the root layout, as the README's Setup shows. `askForStoreReviewIfDue()` counts the day of the call too.
  - `storage` holds the last ask as `{ at, count }`, exported as `StoreReviewAsk`, in place of its time. Give it a storage key of its own: the old key holds a number. A person asked before the update may be asked once more.

  ```diff
  - storeReviewAskedAt: {
  -   key: "@my-app/store-review-asked-at",
  -   schema: z.number().nullable(),
  -   default: null,
  - },
  + lastStoreReviewAsk: {
  +   key: "@my-app/last-store-review-ask",
  +   schema: z.object({ at: z.number(), count: z.int().min(1) }).nullable(),
  +   default: null,
  + },
  ```

  ```diff
    createStoreReview({
      // ...
  -   storage: {
  -     read: () => getStored("storeReviewAskedAt"),
  -     write: (at) => {
  -       setStored("storeReviewAskedAt", at);
  -     },
  -   },
  +   daysOpened: {
  +     count: 2,
  +     storage: {
  +       read: () => getStored("daysOpened"),
  +       write: (days) => {
  +         setStored("daysOpened", [...days]);
  +       },
  +     },
  +   },
  +   storage: {
  +     read: () => getStored("lastStoreReviewAsk"),
  +     write: (ask) => {
  +       setStored("lastStoreReviewAsk", ask);
  +     },
  +   },
    });
  ```

  The Package skill holds the rules for the moment to ask at, with their sources.

## 0.5.1

### Patch Changes

- f0a8188: Each export is documented in a Topic file of the Package skill, under
  `skills/byarcadia-app-store-review/references/`. The README holds no export docs: it is the entry page, and
  its Exports table links each export to its Topic file.
- 7db6026: The type declarations list the same exports in a new order. No API changes.

## 0.5.0

### Minor Changes

- b4f935b: `createStoreReview` takes `isEligible` as optional. Without it, the ask waits only on `daysOpened`, when the app passes it, and the 122 days between asks. An app whose only rule is the days opened can drop its always-true function:

  ```diff
   export const { askForStoreReviewIfDue, watchDaysOpened } = createStoreReview({
     // ...
  -  isEligible: () => true,
     daysOpened: { count: 3, storage: daysOpenedStorage },
   });
  ```

## 0.4.0

### Minor Changes

- bf1e689: **Breaking:** `StoreReviewOperation` gains `"daysOpened"`, for a throw from `daysOpened.storage` (below). An app that types its own reporter over the operations, or maps each one, adds it:

  ```diff
  - type Operation = "storeReview.isAvailable" | "storeReview.requestReview" | "storeReview.write" | "storeReview.asked";
  + type Operation = "storeReview.isAvailable" | "storeReview.requestReview" | "storeReview.write" | "storeReview.asked" | "storeReview.daysOpened";
  ```

  `createStoreReview` takes `daysOpened: { count, storage }`, and asks only once the app was opened on `count` distinct days. `storage` is `{ read, write }` over a list of `YYYY-MM-DD` keys, in the shape of the last-ask `storage`; the list stops growing at `count`. The check runs before `isEligible`, beside the 122 days between asks. The returned object gains `watchDaysOpened()`, which counts today now and at every return to the foreground, and returns its unsubscribe; it records nothing without `daysOpened`. `DaysOpenedConfig` and `DaysOpenedStorage` are exported.

### Patch Changes

- d0c11a2: Copy the "Checking bundles at compile time" and "Days opened" README sections into the Package skills.

## 0.3.4

### Patch Changes

- 1e4d86e: The npm page links to the repository's issues, where a bug or a change is reported. The release carries npm provenance: the registry shows the commit and the workflow run it was built from.

## 0.3.3

### Patch Changes

- c0a287c: The Package skill's description leads with its trigger.

## 0.3.2

### Patch Changes

- 2d9b932: The README's Agent skill section runs `pnpm dlx skills@1.10.0 sync -a claude-code -y`, the current `skills sync`, in place of `skills@1.7.4 experimental_sync`.

## 0.3.1

### Patch Changes

- 2a02e71: The README and the agent skill show their examples in the Layers of a Consumer App's `src/` (ADR 0012): the store review lives in the module that owns it, `src/modules/store-review/`. The skill keeps the layout an app already has and never moves its files. No API changes.

## 0.3.0

### Minor Changes

- b2fa031: **Breaking:** the `react-native` peer is `>=0.88`: Expo SDK 58 is the oldest SDK the Package supports, and its tests run on SDK 58's React Native 0.88 and React 19.3. An app on Expo SDK 57 moves to SDK 58 with the Package:

  ```diff
  - "expo": "~57.0.24",
  - "react-native": "0.86.3",
  + "expo": "~58.0.25",
  + "react-native": "0.88.1",
  ```

- 5b82050: **Breaking:** a throw from `onAsked` is rethrown on a later task, where React Native's global handler, and Sentry with it, receives it. Before, the Package dropped it. In a release build an uncaught error ends the app, so a throwing `onAsked` now crashes where it ran on. The ask stays spent either way.
- 8ccf68f: **Breaking:** an ask is spent once `requestReview` returns, whatever the app's storage does. A `storage.write` that throws no longer leaves the ask unspent. The Package keeps the time of the ask for the life of the factory, still calls `onAsked`, and reports the throw as `"write"`, or rethrows it on a later task when the app passes no `onError`. In a release build that rethrow ends the app, so pass `onError`:

  ```diff
   export const { askForStoreReviewIfDue } = createStoreReview({
     // ...
  +  onError: (cause, { operation }) => {
  +    captureException(cause, { operation });
  +  },
   });
  ```

  A throwing `storage.write` used to ask again at the next call; it now asks again 122 days after the ask.

  `createStoreReview` takes an optional `onError(cause, { operation })`, with `StoreReviewOperation = "isAvailable" | "requestReview" | "write" | "asked"`. A rejection from `isAvailableAsync` or `requestReview` reaches it, and is dropped without it: nothing showed, so the next call asks. A throw from `storage.write` or `onAsked` reaches it too, and is rethrown on a later task without it.

## 0.2.0

### Minor Changes

- 5e402ab: **Breaking:** `createStoreReview` takes the time of the last ask as one `storage: { read, write }` pair, in place of `getLastAskedAt` and `setLastAskedAt`. `StoreReviewStorage` types it.

  ```diff
  - getLastAskedAt: () => getStored("storeReviewAskedAt"),
  - setLastAskedAt: (at) => setStored("storeReviewAskedAt", at),
  + storage: {
  +   read: () => getStored("storeReviewAskedAt"),
  +   write: (at) => setStored("storeReviewAskedAt", at),
  + },
  ```

### Patch Changes

- 8d6e782: A throw from the app's `setLastAskedAt` or `onAsked` is no longer an unhandled promise rejection.
  The ask drops it as it drops a `requestReview` that throws.

## 0.1.1

### Patch Changes

- 43f5405: The setup in the README and the agent skill installs expo-store-review with `pnpm expo install`, so
  its version follows the app's Expo SDK.

## 0.1.0

### Minor Changes

- 1e585a1: First release. `createStoreReview(config)` takes `isAvailableAsync` and `requestReview` from
  expo-store-review, the app's `isEligible` rule, a read and a write of the time of the last ask in
  the app's storage, and `onAsked`. It returns `askForStoreReviewIfDue`, which decides at the call
  whether an ask is due, at most once in 122 days, and asks a second later while the app is active.
  An ask that cannot go out spends nothing. The Package ships an agent skill for Consumer Apps.
