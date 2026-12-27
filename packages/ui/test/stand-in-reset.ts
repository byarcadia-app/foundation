/*
 * Test files share a worker and its modules (`isolate: false`), so each stand-in hands in how to
 * put its module variables back. The list is global: `vi.resetModules()` loads copies that join it.
 */
declare global {
  var standInResets: Set<() => void> | undefined;
}

const resets = (globalThis.standInResets ??= new Set());

/** Called once by a stand-in as it loads. */
export function resetAfterEachTest(reset: () => void): void {
  resets.add(reset);
}

/** Puts back every copy of every stand-in loaded so far. */
export function resetStandIns(): void {
  for (const reset of resets) {
    reset();
  }
}
