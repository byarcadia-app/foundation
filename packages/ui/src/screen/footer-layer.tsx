import type { ReactNode } from "react";
import { View } from "react-native";
import Animated, { useAnimatedStyle } from "react-native-reanimated";
import type { DerivedValue } from "react-native-reanimated";

import type { SideInsets } from "./side-insets.ts";

/** How far above the footer its layer fades in: the height a focused input keeps clear of. */
export const FOOTER_FADE = 24;

type FooterLayerProps = {
  /** How far the keyboard lifts the footer, 0 to 1. */
  lift: DerivedValue<number>;
  sideInsets: SideInsets;
};

/**
 * What a lifted footer stands on: the screen's colour, faded in above it, so content passes under
 * the CTA rather than through it. It shows only while the keyboard is up, and climbs out of the
 * footer's side margins to the screen's edges.
 */
export function FooterLayer({ lift, sideInsets }: FooterLayerProps): ReactNode {
  const animatedStyle = useAnimatedStyle(() => ({ opacity: lift.get() }));

  return (
    <Animated.View
      className="absolute inset-x-0 bottom-0"
      style={[
        { top: -FOOTER_FADE, left: -sideInsets.left, right: -sideInsets.right },
        animatedStyle,
      ]}
      pointerEvents="none">
      {/* `/0`, not `transparent`: a stop of transparent black greys the fade on the way. */}
      <View
        className="bg-linear-to-b from-background/0 to-background"
        style={{ height: FOOTER_FADE }}
      />
      <View className="flex-1 bg-background" />
    </Animated.View>
  );
}
