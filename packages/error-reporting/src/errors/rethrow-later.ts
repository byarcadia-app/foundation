/** A throw nobody can report goes to the global handler on a later task (ADR 0007). */
export function rethrowLater(cause: unknown): void {
  setTimeout(() => {
    throw cause;
  }, 0);
}
