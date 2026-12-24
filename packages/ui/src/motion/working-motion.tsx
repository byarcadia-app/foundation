import { useEffect } from "react";
import type { ReactElement, ReactNode } from "react";
import Animated, {
  cancelAnimation,
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";

import { useReduceMotion } from "#src/accessibility/use-reduce-motion.ts";

/** How much the view grows at the top of a breath, and how long it takes to get there. */
const SWELL = 0.04;
const HALF_BREATH_MS = 900;

export type WorkingMotionProps = {
  /** The view that breathes, such as the drawing of work in progress. */
  children: ReactNode;
  /** The wrapper's own classes, such as `flex-1`, so the view keeps its place in the layout. */
  className?: string;
  testID?: string;
};

/**
 * Swells its view a little and lets it back, over and over, while it is mounted: mount it for as long
 * as the work goes on. Under Reduce Motion the view stands still.
 */
export function WorkingMotion({ children, className, testID }: WorkingMotionProps): ReactElement {
  const isReduceMotion = useReduceMotion();
  const breath = useSharedValue(0);

  useEffect(() => {
    // Each loop runs between rest and the top, so it starts from rest.
    breath.set(0);
    if (!isReduceMotion) {
      breath.set(
        withRepeat(
          withTiming(1, { duration: HALF_BREATH_MS, easing: Easing.inOut(Easing.ease) }),
          -1,
          true,
          undefined,
          // The live setting above decides; Reanimated's own may still hold the launch value.
          ReduceMotion.Never,
        ),
      );
    }
    return () => {
      cancelAnimation(breath);
    };
  }, [isReduceMotion, breath]);

  const style = useAnimatedStyle(() => ({
    transform: [{ scale: isReduceMotion ? 1 : 1 + breath.get() * SWELL }],
  }));

  return (
    <Animated.View
      {...(className === undefined ? {} : { className })}
      {...(testID === undefined ? {} : { testID })}
      style={style}>
      {children}
    </Animated.View>
  );
}
