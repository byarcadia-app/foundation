/**
 * The slice of Reanimated that `accessibility`'s `ReduceMotionBridge` imports; the re-export loads
 * it, and no test here renders the bridge.
 */
export const ReduceMotion = { System: "system", Always: "always", Never: "never" } as const;

export function useReducedMotion(): boolean {
  return false;
}

export function ReducedMotionConfig(): null {
  return null;
}
