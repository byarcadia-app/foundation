/** What a read or a callback nobody awaits was doing when it failed. */
export type RemindersOperation = "readPermission" | "tap";

/** The app's reporter, such as Sentry's `captureException`; its shape is `error-reporting`'s. */
export type RemindersOnError = (cause: unknown, context: { operation: RemindersOperation }) => void;

/**
 * Hands a failure nobody awaits to the app's `onError`. Without one, or when it throws, a later
 * task rethrows it, so React Native's global handler receives it and the caller's flow carries on.
 */
export function reportError(
  onError: RemindersOnError | undefined,
  cause: unknown,
  operation: RemindersOperation,
): void {
  try {
    if (onError === undefined) {
      throw cause;
    }
    onError(cause, { operation });
  } catch (thrown) {
    setTimeout(() => {
      throw thrown;
    }, 0);
  }
}
