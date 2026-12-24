import type { ReactElement, ReactNode } from "react";
import Animated, { useAnimatedStyle } from "react-native-reanimated";

import type { Spring } from "./spring.ts";
import { useArrival } from "./use-arrival.ts";

/** A pop that overshoots once, so it reads as an answer and not as an entrance. */
const SPRING: Spring = { damping: 0.6 };
/** The size the view starts at, of 1. */
const FROM_SCALE = 0.6;

export type SuccessMotionProps = {
  /** The view that marks the success, such as a checkmark. */
  children: ReactNode;
  /** The wrapper's own classes, such as `self-center`, so the view keeps its place in the layout. */
  className?: string;
  testID?: string;
};

/**
 * Pops its view in with a bounce as it mounts; under Reduce Motion it only fades. A new `key` plays
 * it again. It starts at opacity 0, which keeps Liquid Glass from rendering: wrap no glass control
 * in it. It plays no haptic: `haptics` of the app does.
 */
export function SuccessMotion({ children, className, testID }: SuccessMotionProps): ReactElement {
  const { progress, isReduceMotion } = useArrival(SPRING);
  const style = useAnimatedStyle(() => ({
    opacity: progress.get(),
    transform: isReduceMotion ? [] : [{ scale: FROM_SCALE + progress.get() * (1 - FROM_SCALE) }],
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
