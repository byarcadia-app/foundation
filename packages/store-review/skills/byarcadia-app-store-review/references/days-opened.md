# Days opened

Part of the `byarcadia-app-store-review` skill. Read it to hold the first ask until a person has opened the app on a few days.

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

- `storage` has the shape of the last-ask `storage` of [createStoreReview](asking.md#createstorereview): `read(): readonly string[]`, an empty list for
  none, and `write(days: readonly string[])`. The app keeps it as an entry of its storage registry,
  an array of strings, `[]` by default.
- `watchDaysOpened()` counts today now and at every return to the foreground, and returns its
  unsubscribe. Call it once, at launch. Without `daysOpened` it records nothing.
- A day is the device's calendar day, `YYYY-MM-DD`, and counts once. The list stops growing at
  `count`, so storage holds at most that many keys.
- An ask is due only once the list holds `count` days. The Package checks it before `isEligible`,
  when the app passes one, then adds the 122 days between asks.
