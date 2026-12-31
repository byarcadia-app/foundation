/** What was thrown as an `Error`: code outside the Package may throw anything. */
export function toError(cause: unknown): Error {
  return cause instanceof Error ? cause : new Error(String(cause));
}
