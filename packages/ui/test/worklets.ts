/** `scheduleOnRN` with one thread: the function runs at once, where a device runs it on a later frame. */
export function scheduleOnRN<A extends unknown[]>(fun: (...args: A) => void, ...args: A): void {
  fun(...args);
}
