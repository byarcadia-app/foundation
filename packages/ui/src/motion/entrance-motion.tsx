import type { ReactElement, ReactNode } from "react";
import Animated, { useAnimatedStyle } from "react-native-reanimated";

import type { Spring } from "./spring.ts";
import { useArrival } from "./use-arrival.ts";

const SPRING: Spring = {};
/** How far below its place a view starts, in points. */
const RISE = 8;

export type EntranceMotionProps = {
  /** The view that enters. */
  children: ReactNode;
  /** The wrapper's own classes, such as `flex-1`, so the view keeps its place in the layout. */
  className?: string;
  testID?: string;
};

/**
 * Fades its view in and lifts it into place as it mounts; under Reduce Motion it only fades. A new
 * `key` plays it again. It starts at opacity 0, which keeps Liquid Glass from rendering: wrap no
 * glass control in it.
 */
export function EntranceMotion({ children, className, testID }: EntranceMotionProps): ReactElement {
  const { progress, isReduceMotion } = useArrival(SPRING);
  const style = useAnimatedStyle(() => ({
    opacity: progress.get(),
    transform: isReduceMotion ? [] : [{ translateY: (1 - progress.get()) * RISE }],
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
