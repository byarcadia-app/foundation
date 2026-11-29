import { Typography } from "heroui-native";
import { useContext, useState } from "react";
import type { ReactNode } from "react";
import { Pressable, View } from "react-native";
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedReaction,
  useAnimatedStyle,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { scheduleOnRN } from "react-native-worklets";

import { useReduceMotion } from "./accessibility/use-reduce-motion.ts";
import { useReduceTransparency } from "./accessibility/use-reduce-transparency.ts";
import { HeaderScrollContext } from "./header-scroll.ts";
import { useUi } from "./ui-provider.tsx";
import { usePaintedScheme } from "./use-painted-scheme.ts";

/**
 * The scroll over which the band reaches full opacity. Under `BackHeader`'s 8 pt foot, content
 * meets a 44 pt target's lower edge at 8 pt, a third of the way, and its 18 pt glyph at 21 pt.
 */
const BAND_DISTANCE = 24;
/** The scroll that carries the title all the way in. */
const TITLE_DISTANCE = 56;
/** From here the title takes a tap and VoiceOver reads it: half of its way in. */
const TITLE_THRESHOLD = TITLE_DISTANCE / 2;
/** How far the title rises as it arrives. */
const TITLE_RISE = 8;
/** Read-through, not a veil: the content under the band stays legible as shapes. */
const BLUR_INTENSITY = 24;

const FILL = { position: "absolute", top: 0, right: 0, bottom: 0, left: 0 } as const;

export type ScrollHeaderProps = {
  /** The row: a `BackHeader`, or the screen's own row of buttons. */
  children?: ReactNode;
} & (
  | {
      /** Centred on the frame, on one line, arriving with the band. */
      title: string;
      /** Makes the title a button, such as one that opens a picker. */
      onTitlePress?: () => void;
    }
  | { title?: never; onTitlePress?: never }
);

/**
 * The header of a floating `ScreenLayout`: a blur band that fades in as content scrolls under it,
 * ended by a hairline, and a title that arrives with it over the row.
 */
export function ScrollHeader({ title, onTitlePress, children }: ScrollHeaderProps): ReactNode {
  const { haptics, BlurView } = useUi("ScrollHeader");
  const offset = useContext(HeaderScrollContext);
  if (offset === null) {
    throw new Error(
      'ScrollHeader is used outside a floating ScreenLayout header. Pass it as the header of a ScreenLayout with headerMode="floating".',
    );
  }
  if (BlurView === undefined) {
    throw new Error(
      'ScrollHeader needs the app\'s expo-blur. Pass `import * as Blur from "expo-blur"` to UiProvider as blur.',
    );
  }

  const { top } = useSafeAreaInsets();
  const colorScheme = usePaintedScheme();
  const isTransparencyReduced = useReduceTransparency();
  const isMotionReduced = useReduceMotion();
  const [hasTitleArrived, setHasTitleArrived] = useState(false);

  useAnimatedReaction(
    () => offset.get() >= TITLE_THRESHOLD,
    (hasArrived, hadArrived) => {
      if (hasArrived !== hadArrived) {
        scheduleOnRN(setHasTitleArrived, hasArrived);
      }
    },
  );

  // The blur stays static under a fading parent: an animated `intensity` redraws it every frame.
  const bandStyle = useAnimatedStyle(() => ({
    opacity: interpolate(offset.get(), [0, BAND_DISTANCE], [0, 1], Extrapolation.CLAMP),
  }));

  const titleStyle = useAnimatedStyle(() => {
    const arrived = interpolate(offset.get(), [0, TITLE_DISTANCE], [0, 1], Extrapolation.CLAMP);
    const rise = isMotionReduced ? 0 : (1 - arrived) * TITLE_RISE;
    return { opacity: arrived, transform: [{ translateY: rise }] };
  });

  const handleTitlePress = () => {
    haptics.light();
    onTitlePress?.();
  };

  // HeroUI's weight reads the app's `--font-semibold`; a `font-semibold` class sets a weight alone.
  const label = (
    <Typography type="body-sm" color="muted" weight="semibold" numberOfLines={1}>
      {title}
    </Typography>
  );

  return (
    <View pointerEvents="box-none">
      {/* The layout pads this node with the top inset, so the band climbs out of it by as much to
          reach the top of the screen. */}
      <Animated.View
        pointerEvents="none"
        style={[{ ...FILL, top: -top }, bandStyle]}
        testID="scroll-header-band">
        {isTransparencyReduced ? (
          <View className="flex-1 bg-background" testID="scroll-header-solid" />
        ) : (
          <BlurView intensity={BLUR_INTENSITY} tint={colorScheme} style={FILL} />
        )}
        <View
          className="absolute inset-x-0 bottom-0 h-px bg-border"
          testID="scroll-header-hairline"
        />
      </Animated.View>

      {children}

      {/* Over the row, never in it: centred on the frame, and 60 pt clear of each edge, past a
          44 pt button and the 8 pt on either side of it. */}
      {title === undefined ? null : (
        <Animated.View
          pointerEvents={hasTitleArrived ? "box-none" : "none"}
          accessibilityElementsHidden={!hasTitleArrived}
          className="absolute inset-y-0 inset-x-15 items-center justify-center"
          style={titleStyle}
          testID="scroll-header-title">
          {onTitlePress === undefined ? (
            label
          ) : (
            <Pressable
              className="min-h-11 min-w-11 items-center justify-center"
              onPress={handleTitlePress}
              accessibilityRole="button">
              {label}
            </Pressable>
          )}
        </Animated.View>
      )}
    </View>
  );
}
