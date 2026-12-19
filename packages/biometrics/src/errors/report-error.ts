import type { BiometricsOperation } from "#src/unlock/create-biometrics.ts";

/**
 * Hands each SDK throw to `onError`, or drops it without one. A throw from `onError` has no one to
 * report to: a later task hands it to the global handler, and the call still reads `false` (ADR 0007).
 */
export function createReport(
  onError: ((cause: unknown, context: { operation: BiometricsOperation }) => void) | undefined,
): (cause: unknown, operation: BiometricsOperation) => void {
  return (cause, operation) => {
    try {
      onError?.(cause, { operation });
    } catch (thrown) {
      setTimeout(() => {
        throw thrown;
      }, 0);
    }
  };
}
