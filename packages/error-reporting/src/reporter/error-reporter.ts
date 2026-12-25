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

const hasSafeCode = (cause: unknown): cause is { code: string | number } =>
  typeof cause === "object" && cause !== null && "code" in cause && isSafeCode(cause.code);

export function createErrorReporter<Operation extends string>(): ErrorReporter<Operation> {
  function captureException(cause: unknown, { operation }: { operation: Operation }): void {
    if (__DEV__) {
      // `log`, not `error` or `warn`: those raise LogBox over the screen being tested.
      console.log(`[sentry] ${operation}`, cause);
      return;
    }

    // The original error keeps its stack. Anything else thrown is reported by its code alone, as the
    // rest of it may be a person's text.
    const code = hasSafeCode(cause) ? `: ${cause.code}` : "";
    const reported = cause instanceof Error ? cause : new Error(`A thrown non-Error value${code}`);
    Sentry.captureException(reported, { tags: { operation } });
  }

  return {
    captureException,
    reportRejection: (operation) => (cause) => {
      captureException(cause, { operation });
    },
  };
}
