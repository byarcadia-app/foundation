import type { StoreReviewConfig } from "#src/ask/create-store-review.ts";

/**
 * What failed: the SDK's `isAvailableAsync` or `requestReview`, the app's `storage.write` or
 * `onAsked`, or the app's `daysOpened.storage` while it records a day.
 */
export type StoreReviewOperation =
  | "isAvailable"
  | "requestReview"
  | "write"
  | "asked"
  | "daysOpened";

const SDK_OPERATIONS: ReadonlySet<StoreReviewOperation> = new Set(["isAvailable", "requestReview"]);

/** A throw nobody can report goes to the global handler on a later task (ADR 0007). */
function rethrowLater(cause: unknown): void {
  setTimeout(() => {
    throw cause;
  }, 0);
}

/**
 * Hands each failure to `onError`. Without it, the SDK's failure is the platform's answer, not the
 * app's bug, and is dropped; a throw from the app's own `storage.write` or `onAsked` is rethrown.
 */
export function createReport(
  config: Pick<StoreReviewConfig, "onError">,
): (cause: unknown, operation: StoreReviewOperation) => void {
  return (cause, operation) => {
    if (!config.onError) {
      if (!SDK_OPERATIONS.has(operation)) {
        rethrowLater(cause);
      }
      return;
    }

    try {
      config.onError(cause, { operation });
    } catch (thrown) {
      rethrowLater(thrown);
    }
  };
}
