import type { ReactNode } from "react";
import type { LayoutChangeEvent } from "react-native";
import { useReanimatedKeyboardAnimation } from "react-native-keyboard-controller";
import Animated, { useAnimatedStyle, useDerivedValue } from "react-native-reanimated";
import type { DerivedValue } from "react-native-reanimated";

import { FooterLayer } from "./footer-layer.tsx";
import { useScreenGround } from "./screen-ground.ts";
import { ScrollFade } from "./scroll-fade.tsx";
import type { SideInsets } from "./side-insets.ts";

type ScreenFooterProps = {
  children: ReactNode;
  className: string;
  /** The home indicator's inset, which the footer drops as it lifts. */
  bottomInset: number;
  sideInsets: SideInsets;
  sideMargin: { marginLeft: number; marginRight: number } | undefined;
  /** How far the content still scrolls below the viewport, where the scaffold scrolls it. */
  remaining: DerivedValue<number> | undefined;
  onLayout: (event: LayoutChangeEvent) => void;
  /** The colour under the footer; the theme's background without one. */
  ground?: string | undefined;
};

/**
 * The footer, which rides the keyboard. iPhone Duo folding makes iOS announce a keyboard of no
 * height, with no hide after it at times: the library's `progress` then stays at 1, so a footer on
 * its `KeyboardStickyView` stays lifted. This one lifts only while the keyboard has a height.
 */
export function ScreenFooter({
  children,
  className,
  bottomInset,
  sideInsets,
  sideMargin,
  remaining,
  onLayout,
  ground,
}: ScreenFooterProps): ReactNode {
  const { height, progress } = useReanimatedKeyboardAnimation();
  // The library's height is negative while the keyboard is up.
  const lift = useDerivedValue(() => (height.get() < 0 ? progress.get() : 0));

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: height.get() + lift.get() * bottomInset }],
  }));

  return (
    <Animated.View className={className} style={[sideMargin, animatedStyle]} onLayout={onLayout}>
      {remaining === undefined ? null : (
        <ScrollFade remaining={remaining} lift={lift} sideInsets={sideInsets} ground={ground} />
      )}
      {/* Before the footer, so the footer paints over its own layer. */}
      <FooterLayer lift={lift} sideInsets={sideInsets} ground={ground} />
      {children}
    </Animated.View>
  );
}

/** A sheet's footer: on the colour of its `className`, or on the overlay `useBarOptions` paints it in. */
export function SheetFooter({
  screenClassName,
  ...props
}: Omit<ScreenFooterProps, "ground"> & { screenClassName: string | undefined }): ReactNode {
  return <ScreenFooter {...props} ground={useScreenGround(screenClassName, "--color-overlay")} />;
}
