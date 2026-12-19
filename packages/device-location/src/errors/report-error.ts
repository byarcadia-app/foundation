/** What a read nobody awaits was doing when it failed. */
export type DeviceLocationOperation = "readPermission";

/** The app's reporter, such as Sentry's `captureException`. */
export type DeviceLocationOnError = (
  cause: unknown,
  context: { operation: DeviceLocationOperation },
) => void;

/**
 * Hands a failure nobody awaits to `onError` once per operation: a failing read fails at every return
 * to the foreground. Without `onError` it is dropped; a throw from `onError` is rethrown later.
 */
export function createReportOnce(
  onError: DeviceLocationOnError | undefined,
): (cause: unknown, operation: DeviceLocationOperation) => void {
  const reported = new Set<DeviceLocationOperation>();

  return (cause, operation) => {
    if (onError === undefined || reported.has(operation)) {
      return;
    }
    reported.add(operation);
    try {
      onError(cause, { operation });
    } catch (thrown) {
      setTimeout(() => {
        throw thrown;
      }, 0);
    }
  };
}
