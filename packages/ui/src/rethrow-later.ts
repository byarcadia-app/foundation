import type { UiErrorHandler } from "./ui-modules.ts";
import type { UiOperation } from "./ui-operation.ts";

/**
 * Hands an error the Package has no one to report to over to React Native's global handler, and
 * Sentry with it, on a later task, so the Package's own flow carries on (ADR 0007).
 */
export function rethrowLater(cause: unknown): void {
  setTimeout(() => {
    throw cause;
  }, 0);
}

/**
 * A throw from one of the app's callbacks: to the app's `onError`, or on a later task without one,
 * and a throw from `onError` itself on a later task too (ADR 0007).
 */
export function reportThrow(
  onError: UiErrorHandler | undefined,
  cause: unknown,
  operation: UiOperation,
): void {
  if (onError === undefined) {
    rethrowLater(cause);
    return;
  }
  try {
    onError(cause, { operation });
  } catch (thrown) {
    rethrowLater(thrown);
  }
}
