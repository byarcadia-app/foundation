import { useEffect } from "react";
import {
  Easing,
  ReduceMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import type { SharedValue } from "react-native-reanimated";

import { useReduceMotion } from "#src/accessibility/use-reduce-motion.ts";

import { springConfig } from "./spring.ts";
import type { Spring } from "./spring.ts";

/** Under Reduce Motion a view arrives with a 200 ms fade, as `SwipePager` changes a page. */
const FADE_MS = 200;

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
        ? // The fade is the Reduce Motion form itself, so it runs whatever the setting.
          withTiming(1, {
            duration: FADE_MS,
            easing: Easing.out(Easing.ease),
            reduceMotion: ReduceMotion.Never,
          })
        : withSpring(1, springConfig(spring)),
    );
  }, [isReduceMotion, progress, spring]);

  return { progress, isReduceMotion };
}
