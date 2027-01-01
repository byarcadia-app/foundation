/** `deleteAll` could not ask the cloud what it holds, so nobody knows whether a copy is there. */
export class CopiesNotListedError extends Error {
  constructor(cause: unknown) {
    super("The cloud did not list the copies", { cause });
    this.name = "CopiesNotListedError";
  }
}
