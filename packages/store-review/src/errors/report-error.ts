import type { StoreReviewOperation } from "#src/ask/create-store-review.ts";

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
  onError: ((cause: unknown, context: { operation: StoreReviewOperation }) => void) | undefined,
): (cause: unknown, operation: StoreReviewOperation) => void {
  return (cause, operation) => {
    if (!onError) {
      if (!SDK_OPERATIONS.has(operation)) {
        rethrowLater(cause);
      }
      return;
    }

    try {
      onError(cause, { operation });
    } catch (thrown) {
      rethrowLater(thrown);
    }
  };
}
