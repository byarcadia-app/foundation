/**
 * Reports each error object once, however often or from however many places it is handed over:
 * a read that fails holds one `Error`, and a new failure is a new one.
 */
export function onceReporter<Operation extends string>(
  capture: (cause: Error, context: { operation: Operation }) => void,
) {
  const reported = new WeakSet<Error>();

  return (error: Error | null, operation: Operation): void => {
    if (error === null || reported.has(error)) {
      return;
    }

    reported.add(error);
    capture(error, { operation });
  };
}
