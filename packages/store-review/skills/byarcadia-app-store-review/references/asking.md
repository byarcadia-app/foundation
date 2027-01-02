# Asking for a review

Part of the `byarcadia-app-store-review` skill. Read it to pick the moment the app asks for a rating, and to test that.

## The moment

The platforms' rules and the app's own chance of a good rating point the same way:

- **After a success the person has had more than once**, such as a saved entry or a finished task,
  on a calm screen with nothing left to do on it.
- **Outside the introduction and the paywall.** Apple advises against asking during onboarding, and
  developers report rejections under App Review Guideline 5.6.3 for it. The first day opened never
  asks when `daysOpened.count` is 2.
- **On a day without a refusal or a failure**: call `noteFailure()` on an error or a failure the
  person saw, and after a declined offer wait for a later day through `isEligible`.
- **On its own condition.** An ask that waits for another sheet or offer never comes when that one
  does not show.
- **The native prompt alone.** Apple disallows custom review prompts (5.6.1) and filtered or
  rewarded reviews (section 3), and Google Play forbids a question such as "Do you like the app?"
  before the prompt.
- **A "Rate" row in Settings** stays there for whoever wants to write.

The sources: [App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/),
[Ratings and reviews](https://developer.apple.com/design/human-interface-guidelines/ratings-and-reviews)
in the HIG, and [Google Play's in-app review](https://developer.android.com/guide/playcore/in-app-review).

## createStoreReview

`createStoreReview(config)` returns `{ askForStoreReviewIfDue, noteFailure, watchDaysOpened }`:

| field               | type                                       |                                                                                                                       |
| ------------------- | ------------------------------------------ | --------------------------------------------------------------------------------------------------------------------- |
| `isAvailableAsync`  | `() => Promise<boolean>`                   | `isAvailableAsync` from expo-store-review                                                                             |
| `requestReview`     | `() => Promise<void>`                      | `requestReview` from expo-store-review                                                                                |
| `isEligible`        | `() => boolean`, optional                  | the app's own rule for whether the moment may ask at all; without it, every moment may                                |
| `storage`           | `{ read, write }`                          | the last ask, `{ at, count }`: its time in epoch milliseconds and its number from 1; `read()` returns `null` for none |
| `daysOpened`        | `{ count, storage }`                       | the distinct days the app must have been opened before each ask; see [Days opened](days-opened.md#days-opened)        |
| `failureDayStorage` | `{ read, write }`, optional                | the day of the last failure, a `YYYY-MM-DD` key; `read()` returns `null` for none; without it, memory keeps it        |
| `onAsked`           | `() => void`, optional                     | called once an ask is spent                                                                                           |
| `onError`           | `(cause, { operation }) => void`, optional | called with each failure, under its operation; pass it in production                                                  |

- `isEligible` holds what only the app knows: a count of saved moments, a later day than another
  one-time sheet, a Premium state. The Package adds the days opened and the days between asks.
- `noteFailure()` records the device's local day, and no ask opens on it; the next day may ask. With
  `failureDayStorage`, a relaunch on that day still does not ask. A write that threw is tried again
  at the next `noteFailure()`.
- The Package keeps no key of its own. To make the next call ask in a development build, clear the
  stored ask, and make `isEligible()` true when the app passes it.
- `onAsked` is the Package's one event: the app tracks it under a name its own registry declares.
  It counts asks, not showings: judge the asks by the ratings per day in App Store Connect.

## When it asks

`askForStoreReviewIfDue()` decides at the call and asks a second later:

- An ask is due when `daysOpened.count` distinct days were opened since the last ask, no failure was
  noted today, `isEligible()` is true when the app passes it, and the gap after the last ask is over:
  3 calendar days after the first, 7 after the second, 30 after each later one. With a count of 2, the
  earliest asks fall on day 2, 5 and 12.
- iOS shows the prompt at most three times in 365 days and ignores every call past that. It never
  says whether one showed, so the Package keeps no cap of its own and tries again every 30 days.
  Google Play has a quota too, and may show nothing for a second ask within a month.
- The prompt follows 1 s after the call, never inside it. StoreKit says not to ask in response to
  a button tap, and Expo not to ask from a button or while the person navigates.
- Right before the prompt, after `isAvailableAsync()`, it checks the failure day and `isEligible()`
  again. A "no" there spends no ask, writes nothing and skips `onAsked`, so the next good moment
  asks. A throw there, or from `failureDayStorage`, is a "no" and reaches `onError`.
- At that second it asks only while `AppState.currentState` is `active` and `isAvailableAsync()`
  resolves `true`: never on TestFlight, nor on Android without the Play Store.
- An ask is spent once `requestReview` returns: the Package keeps the time of the call and
  its number for the life of the factory, writes them through `storage.write`, then calls `onAsked`.
  The later of that ask and the stored one counts, so the next call finds the ask spent whether or
  not the write went through.
- An ask skipped at that second, or a `requestReview` or `isAvailableAsync` that rejects, spends
  nothing, and the next call asks again. iOS throws without a foreground scene, Android when Play's
  review flow fails.
- One ask waits at a time, so a double tap asks once.

## Testing

The Package ships no `./testing` entry: it reaches the store only through the functions the app
passes in. In the app's tests, pass fakes for `isAvailableAsync`, `requestReview`, `storage` and
`daysOpened.storage`, and for `isEligible` and `failureDayStorage` when the app passes them, and
advance fake timers by the one-second delay before the ask.
