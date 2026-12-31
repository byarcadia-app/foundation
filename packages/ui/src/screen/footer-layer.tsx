import type { ReactNode } from "react";
import { View } from "react-native";
import Animated, { useAnimatedStyle } from "react-native-reanimated";
import type { DerivedValue } from "react-native-reanimated";

import { groundFade } from "./ground-fade.ts";
import type { SideInsets } from "./side-insets.ts";

/** How far above the footer its layer fades in: the height a focused input keeps clear of. */
export const FOOTER_FADE = 24;

type FooterLayerProps = {
  /** How far the keyboard lifts the footer, 0 to 1. */
  lift: DerivedValue<number>;
  sideInsets: SideInsets;
  /** A colour other than the theme's background, which classes draw. */
  ground: string | undefined;
};

/**
 * What a lifted footer stands on: the screen's colour, faded in above it, so content passes under
 * the CTA rather than through it. It shows only while the keyboard is up, and climbs out of the
 * footer's side margins to the screen's edges.
 */
export function FooterLayer({ lift, sideInsets, ground }: FooterLayerProps): ReactNode {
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
        className={ground === undefined ? "bg-linear-to-b from-background/0 to-background" : ""}
        style={{ height: FOOTER_FADE, ...groundFade(ground) }}
      />
      <View
        className={ground === undefined ? "flex-1 bg-background" : "flex-1"}
        // No key at all without a ground: an undefined colour would win over the class.
        style={ground === undefined ? undefined : { backgroundColor: ground }}
      />
    </Animated.View>
  );
}
