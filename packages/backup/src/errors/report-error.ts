import type { BackupOperation, BackupOptions } from "#src/backup/options.ts";

// React Native and Node both run it, and the Package's lib, ES2022 alone, declares no timer.
declare const setTimeout: (callback: () => void, delay: number) => void;

/**
 * Hands a failure nobody awaits to `onError`. A throw from `onError` itself is rethrown on a later
 * task, so it changes no result and reaches React Native's global handler.
 */
export function createReport(
  onError: BackupOptions<never>["onError"],
): (cause: unknown, operation: BackupOperation) => void {
  return (cause, operation) => {
    try {
      onError(cause, { operation });
    } catch (thrown) {
      setTimeout(() => {
        throw thrown;
      }, 0);
    }
  };
}
