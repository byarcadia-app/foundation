/**
 * Whether `apiKey` is a RevenueCat Test Store key in a Release build, where RevenueCat aborts the
 * app it configures with one. The README's quick start shows the app's guard around `configure`.
 */
export const isTestStoreKeyInRelease = (apiKey: string | undefined): boolean =>
  !__DEV__ && apiKey?.startsWith("test_") === true;
