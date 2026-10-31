import { useEffect } from "react";

export const ReduceMotion = { System: "system", Always: "always", Never: "never" } as const;

type Mode = (typeof ReduceMotion)[keyof typeof ReduceMotion];

let atLaunch = false;
// Reanimated's `ReducedMotionManager`: what an animation with the default `ReduceMotion.System` obeys.
let isReducingMotion = false;
let mountedConfigs = 0;
const warnings: string[] = [];

/** What Reanimated read from iOS as the app launched; it never reads again. */
export function launchWithReduceMotion(isEnabled: boolean): void {
  atLaunch = isEnabled;
  isReducingMotion = isEnabled;
}

export function useReducedMotion(): boolean {
  return atLaunch;
}

/** Overrides the launch value while mounted, warns as a development build does, and restores it on unmount. */
export function ReducedMotionConfig({ mode }: { mode: Mode }): null {
  useEffect(() => {
    warnings.push(`Reduced motion setting is overwritten with mode '${mode}'.`);
    mountedConfigs += 1;
    return () => {
      mountedConfigs -= 1;
    };
    // Reanimated warns once per mount, with the first mode.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const wasReducingMotion = isReducingMotion;
    isReducingMotion = mode === ReduceMotion.System ? atLaunch : mode === ReduceMotion.Always;
    return () => {
      isReducingMotion = wasReducingMotion;
    };
  }, [mode]);

  return null;
}

/** Whether an animation that follows the system setting skips its motion now. */
export function isReanimatedReducingMotion(): boolean {
  return isReducingMotion;
}

/** How many `ReducedMotionConfig` overrides are mounted now. */
export function mountedConfigCount(): number {
  return mountedConfigs;
}

/** The warnings every `ReducedMotionConfig` mounted so far has logged. */
export function reducedMotionWarnings(): readonly string[] {
  return warnings;
}
