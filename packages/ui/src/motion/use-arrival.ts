import { useEffect } from "react";
import { ReduceMotion, useSharedValue, withSpring } from "react-native-reanimated";
import type { SharedValue } from "react-native-reanimated";

import { useReduceMotion } from "#src/accessibility/use-reduce-motion.ts";

import { reduceMotionFade } from "./reduce-motion-fade.ts";
import { springConfig } from "./spring.ts";
import type { Spring } from "./spring.ts";

/**
 * A progress from 0 to 1, run as the view mounts: by `spring`, or by a plain fade under Reduce
 * Motion. `spring` keeps one identity between renders.
 */
export function useArrival(spring: Spring): {
  progress: SharedValue<number>;
  isReduceMotion: boolean;
} {
  const isReduceMotion = useReduceMotion();
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.set(
      isReduceMotion
        ? reduceMotionFade()
        : // The live setting above decides; Reanimated's own may still hold the launch value.
          withSpring(1, { ...springConfig(spring), reduceMotion: ReduceMotion.Never }),
    );
  }, [isReduceMotion, progress, spring]);

  return { progress, isReduceMotion };
}
