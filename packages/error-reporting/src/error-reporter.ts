import * as Sentry from "@sentry/react-native";

/** What an app reports through, typed by the app's own union of operations. */
export type ErrorReporter<Operation extends string> = {
  captureException: (cause: unknown, context: { operation: Operation }) => void;
  /** For a `.catch` on work nobody awaits, so its rejection is reported instead of dropped. */
  reportRejection: (operation: Operation) => (cause: unknown) => void;
};

export function createErrorReporter<Operation extends string>(): ErrorReporter<Operation> {
  function captureException(cause: unknown, { operation }: { operation: Operation }): void {
    if (__DEV__) {
      // `log`, not `error` or `warn`: those raise LogBox over the screen being tested.
      console.log(`[sentry] ${operation}`, cause);
      return;
    }

    // The original error keeps its stack. Anything else thrown is reported without its value,
    // which may be a person's text.
    Sentry.captureException(
      cause instanceof Error ? cause : new Error("A thrown non-Error value"),
      {
        tags: { operation },
      },
    );
  }

  return {
    captureException,
    reportRejection: (operation) => (cause) => {
      captureException(cause, { operation });
    },
  };
}
