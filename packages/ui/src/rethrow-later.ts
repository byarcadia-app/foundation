/**
 * Hands an error the Package has no one to report to over to React Native's global handler, and
 * Sentry with it, on a later task, so the Package's own flow carries on (ADR 0007).
 */
export function rethrowLater(cause: unknown): void {
  setTimeout(() => {
    throw cause;
  }, 0);
}
