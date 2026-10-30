# @byarcadia-app/payments

## 0.2.0

### Minor Changes

- bd57c1c: `onTrackEvent` receives its params as `PaymentsEventParams`, a record of string, number or boolean
  values, which the Package exports. A handler typed with `Record<string, unknown>` fits it; a call to
  the context's `onTrackEvent` passes only values of those three types.

### Patch Changes

- 2dbaa14: The `react` and `react-native-purchases` peers accept their tested majors only, `^19.0.0` and
  `^10.0.0`, so a new major of either asks for a release of the Package first.

## 0.1.0

### Minor Changes

- First release. It replaces `@byarcadia-app/plutus@0.2.0` with the same behaviour, ships ESM only,
  and renames each `Plutus*` export to `Payments*`.
