# @byarcadia-app/store-review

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
