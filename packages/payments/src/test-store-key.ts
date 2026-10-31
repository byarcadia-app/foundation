/**
 * Whether `apiKey` is a RevenueCat Test Store key in a Release build, where RevenueCat aborts the
 * app it configures with one. The app then skips `Purchases.configure`, and `PaymentsProvider`
 * reports `INIT_FAILED` and loads no offerings.
 *
 * @example
 * if (isTestStoreKeyInRelease(apiKey)) {
 *   report(new Error("A Test Store key in a Release build"));
 * } else {
 *   Purchases.configure({ apiKey });
 * }
 */
export const isTestStoreKeyInRelease = (apiKey: string | undefined): boolean =>
  !__DEV__ && apiKey?.startsWith("test_") === true;
