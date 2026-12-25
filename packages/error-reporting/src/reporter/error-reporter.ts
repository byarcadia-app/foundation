import * as Sentry from "@sentry/react-native";

export type ErrorReporter<Operation extends string> = {
  captureException: (cause: unknown, context: { operation: Operation }) => void;
  /** For a `.catch` on work nobody awaits, so its rejection is reported instead of dropped. */
  reportRejection: (operation: Operation) => (cause: unknown) => void;
};

// A string of digits is no fixed word: it may be a number a person typed.
const FIXED_WORD = /^[A-Z][A-Z_]*$/;

const isSafeCode = (code: unknown): code is string | number =>
  typeof code === "string" ? FIXED_WORD.test(code) : Number.isSafeInteger(code);

const hasCode = (cause: unknown): cause is { code: unknown } =>
  typeof cause === "object" && cause !== null && "code" in cause;

export function createErrorReporter<Operation extends string>(): ErrorReporter<Operation> {
  function captureException(cause: unknown, { operation }: { operation: Operation }): void {
    if (__DEV__) {
      // `log`, not `error` or `warn`: those raise LogBox over the screen being tested.
      console.log(`[sentry] ${operation}`, cause);
      return;
    }

    // The original error keeps its stack. Anything else thrown is reported by its code alone, as the
    // rest of it may be a person's text.
    const code = hasCode(cause) ? cause.code : undefined;
    const suffix = isSafeCode(code) ? `: ${code}` : "";
    const reported =
      cause instanceof Error ? cause : new Error(`A thrown non-Error value${suffix}`);
    Sentry.captureException(reported, { tags: { operation } });
  }

  return {
    captureException,
    reportRejection: (operation) => (cause) => {
      captureException(cause, { operation });
    },
  };
}
