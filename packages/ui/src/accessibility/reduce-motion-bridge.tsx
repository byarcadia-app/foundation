import type { ReactElement } from "react";
import { ReduceMotion, ReducedMotionConfig, useReducedMotion } from "react-native-reanimated";

import { useReduceMotion } from "./use-reduce-motion.ts";

/**
 * Carries a change to Reduce Motion after launch to Reanimated, which reads it once. It mounts
 * `ReducedMotionConfig` only while the setting differs from its launch value: a mounted one warns
 * on every development launch.
 */
export function ReduceMotionBridge(): ReactElement | null {
  const isReduceMotion = useReduceMotion();
  const wasReduceMotionAtLaunch = useReducedMotion();

  return isReduceMotion === wasReduceMotionAtLaunch ? null : (
    <ReducedMotionConfig mode={isReduceMotion ? ReduceMotion.Always : ReduceMotion.Never} />
  );
}
