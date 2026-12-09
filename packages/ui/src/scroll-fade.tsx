import type { ReactNode } from "react";
import { View } from "react-native";
import { useReanimatedKeyboardAnimation } from "react-native-keyboard-controller";
import Animated, { Extrapolation, interpolate, useAnimatedStyle } from "react-native-reanimated";
import type { DerivedValue } from "react-native-reanimated";

import type { SideInsets } from "./side-insets.ts";

/** How much of the content's last stretch fades into the footer. */
const SCROLL_FADE = 40;

type ScrollFadeProps = {
  /** The footer's side margins, which the fade climbs out of to reach the screen's edges. */
  sideInsets: SideInsets;
  /** How far the content still scrolls below the viewport. */
  remaining: DerivedValue<number>;
};

/**
 * The content dissolves into the footer while more scrolls below, and the fade is gone by the end,
 * so the last line is never covered. It yields to `FooterLayer` while the keyboard is up.
 */
export function ScrollFade({ remaining, sideInsets }: ScrollFadeProps): ReactNode {
  const { progress } = useReanimatedKeyboardAnimation();

  const animatedStyle = useAnimatedStyle(() => ({
    opacity:
      interpolate(remaining.get(), [0, SCROLL_FADE], [0, 1], Extrapolation.CLAMP) *
      (1 - progress.get()),
  }));

  return (
    <Animated.View
      className="absolute inset-x-0"
      style={[
        {
          top: -SCROLL_FADE,
          height: SCROLL_FADE,
          left: -sideInsets.left,
          right: -sideInsets.right,
        },
        animatedStyle,
      ]}
      pointerEvents="none">
      <View className="flex-1 bg-linear-to-b from-background/0 to-background" />
    </Animated.View>
  );
}
