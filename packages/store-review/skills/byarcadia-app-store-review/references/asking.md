# Asking for a review

Part of the `byarcadia-app-store-review` skill. Read it to pick the moment the app asks for a rating, and to test that.

## createStoreReview

`createStoreReview(config)` returns `{ askForStoreReviewIfDue, watchDaysOpened }`:

| field              | type                                       |                                                                                                                     |
| ------------------ | ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------- |
| `isAvailableAsync` | `() => Promise<boolean>`                   | `isAvailableAsync` from expo-store-review                                                                           |
| `requestReview`    | `() => Promise<void>`                      | `requestReview` from expo-store-review                                                                              |
| `isEligible`       | `() => boolean`, optional                  | the app's own rule for whether the moment may ask at all; without it, every moment may                              |
| `storage`          | `{ read, write }`                          | the time of the last ask, in epoch milliseconds: `read(): number \| null`, `null` for none; `write(at: number)`     |
| `daysOpened`       | `{ count, storage }`, optional             | the distinct days the app must have been opened before the first ask; see [Days opened](days-opened.md#days-opened) |
| `onAsked`          | `() => void`, optional                     | called once an ask is spent                                                                                         |
| `onError`          | `(cause, { operation }) => void`, optional | called with each failure, under its operation; pass it in production                                                |

- `isEligible` holds what only the app knows: a count of saved moments, a later day than another
  one-time sheet, a Premium state. The Package adds the 122 days between asks.
- An app whose only rule is `daysOpened` passes no `isEligible`: the ask then waits only on the
  days opened and the 122 days between asks.
- The Package keeps no key of its own. To make the next call ask in a development build, clear the
  stored time, and make `isEligible()` true when the app passes it.
- `onAsked` is the Package's one event: the app tracks it under a name its own registry declares.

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
  of the factory, writes it through `storage.write`, then calls `onAsked`. An ask is due only when both that time and the stored one are 122 days old. iOS never says whether
  the prompt showed. The next call finds the ask spent, whether or not the write went through.
- An ask skipped at that second, or a `requestReview` or `isAvailableAsync` that rejects, spends
  nothing, and the next call asks again. iOS throws without a foreground scene, Android when Play's
  review flow fails.
- One ask waits at a time, so a double tap asks once.

## Testing

The Package ships no `./testing` entry: it reaches the store only through the functions the app
passes in. In the app's tests, pass fakes for `isAvailableAsync`, `requestReview` and `storage`, and
for `isEligible` and `daysOpened.storage` when the app passes them, and advance fake timers by the
one-second delay before the ask.
