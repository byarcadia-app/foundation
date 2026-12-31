import type { ReactNode } from "react";
import { View } from "react-native";
import Animated, { Extrapolation, interpolate, useAnimatedStyle } from "react-native-reanimated";
import type { DerivedValue } from "react-native-reanimated";

import { EdgeFade } from "./edge-fade.tsx";
import { groundFade } from "./ground-fade.ts";
import type { SideInsets } from "./side-insets.ts";

/** How much of the content's last stretch fades into the footer. */
const SCROLL_FADE = 40;

type ScrollFadeProps = {
  /** The footer's side margins, which the fade climbs out of to reach the screen's edges. */
  sideInsets: SideInsets;
  /** How far the content still scrolls below the viewport. */
  remaining: DerivedValue<number>;
  /** How far the keyboard lifts the footer, 0 to 1. */
  lift: DerivedValue<number>;
  /** A colour other than the theme's background, which classes draw. */
  ground: string | undefined;
};

/**
 * The content dissolves into the footer while more scrolls below, and the fade is gone by the end,
 * so the last line is never covered. It yields to `FooterLayer` while the keyboard is up.
 */
export function ScrollFade({ remaining, lift, sideInsets, ground }: ScrollFadeProps): ReactNode {
  const animatedStyle = useAnimatedStyle(() => ({
    opacity:
      interpolate(remaining.get(), [0, SCROLL_FADE], [0, 1], Extrapolation.CLAMP) *
      (1 - lift.get()),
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
      {ground === undefined ? (
        <EdgeFade edge="bottom" height={SCROLL_FADE} />
      ) : (
        <View style={{ height: SCROLL_FADE, ...groundFade(ground) }} />
      )}
    </Animated.View>
  );
}
