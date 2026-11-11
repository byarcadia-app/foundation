/** What a read or a callback nobody awaits was doing when it failed. */
export type RemindersOperation = "readPermission" | "tap";

/** The app's reporter, such as Sentry's `captureException`; its shape is `error-reporting`'s. */
export type RemindersOnError = (cause: unknown, context: { operation: RemindersOperation }) => void;

/** The operations whose failure is the platform's answer, not the app's bug. */
const SDK_OPERATIONS: readonly RemindersOperation[] = ["readPermission"];

/**
 * Hands a failure nobody awaits to the app's `onError`. Without one, a vendor SDK's failure is
 * dropped, since a rethrow ends a release build; any other failure, and a throw from `onError`,
 * is rethrown on a later task.
 */
export function reportError(
  onError: RemindersOnError | undefined,
  cause: unknown,
  operation: RemindersOperation,
): void {
  try {
    if (onError === undefined) {
      if (SDK_OPERATIONS.includes(operation)) {
        return;
      }
      throw cause;
    }
    onError(cause, { operation });
  } catch (thrown) {
    setTimeout(() => {
      throw thrown;
    }, 0);
  }
}
