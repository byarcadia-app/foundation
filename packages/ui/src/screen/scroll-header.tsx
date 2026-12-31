import { cn, PressableFeedback, Typography } from "heroui-native";
import { useContext, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { View } from "react-native";
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedReaction,
  useAnimatedStyle,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

import { useReduceMotion } from "#src/accessibility/use-reduce-motion.ts";
import { useReduceTransparency } from "#src/accessibility/use-reduce-transparency.ts";
import { appPressProps } from "#src/buttons/press-feedback.ts";
import { usePressDim } from "#src/buttons/use-press-dim.ts";
import { reportThrow } from "#src/provider/rethrow-later.ts";
import type { UiOperation } from "#src/provider/ui-operation.ts";
import { useUi } from "#src/provider/ui-provider.tsx";
import { usePaintedScheme } from "#src/provider/use-painted-scheme.ts";

import { HeaderScrollContext } from "./header-scroll.ts";
import type { HeaderScroll } from "./header-scroll.ts";
import { useScreenGround } from "./screen-ground.ts";
import { SoftEdge } from "./soft-edge.tsx";
import type { HeaderEdge } from "./soft-edge.tsx";
import { useTitleClearance } from "./title-clearance.ts";

/**
 * The scroll over which the band reaches full opacity. Under `BackHeader`'s 8 pt foot, content
 * meets a 44 pt target's lower edge at 8 pt, a third of the way, and its 18 pt glyph at 21 pt.
 */
const BAND_DISTANCE = 24;
/** The scroll past `titleArrivalOffset` that carries the title all the way in. */
const TITLE_DISTANCE = 56;
/** The scroll past `titleArrivalOffset` from which the title takes a tap and reaches VoiceOver. */
const TITLE_THRESHOLD = TITLE_DISTANCE / 2;
/**
 * How far Dynamic Type grows the title, as far as an iOS inline navigation title, so it keeps clear
 * of the row's buttons.
 */
const TITLE_MAX_FONT_SCALE = 1.3;
/** How far the title rises as it arrives. */
const TITLE_RISE = 8;
/** Read-through, not a veil: the content under the band stays legible as shapes. */
const BLUR_INTENSITY = 24;

const FILL = { position: "absolute", top: 0, right: 0, bottom: 0, left: 0 } as const;

/** What `UiProvider`'s `onError` receives as `operation` when `onTitleArrivedChange` throws. */
const TITLE_ARRIVED_OPERATION: UiOperation = "ui.scrollHeader.titleArrivedChange";

/** The title and what goes with it: a header takes the title with them, or none of them. */
type ScrollHeaderTitleProps = {
  /** Centred on the frame, on one line, arriving with the band. */
  title: string;
  /** What VoiceOver reads for the title in place of `title`, such as "Warsaw, change place". */
  titleAccessibilityLabel?: string;
  titleTestID?: string;
  /** Makes the title a button, such as one that opens a picker. */
  onTitlePress?: () => void;
  /** Told each time the title takes over from the screen's own large title, or gives it back. */
  onTitleArrivedChange?: (hasArrived: boolean) => void;
  /** Where the title starts to arrive, such as the large title's bottom edge; 0 by default. */
  titleArrivalOffset?: number;
};

export type ScrollHeaderProps = {
  /** The row: a `BackHeader`, or the screen's own row of buttons. */
  children?: ReactNode;
  /** How the band ends; `UiProvider`'s `headerEdge` when absent. */
  headerEdge?: HeaderEdge;
} & (ScrollHeaderTitleProps | { [Key in keyof ScrollHeaderTitleProps]?: never });

/** The band under Reduce Transparency: the colour a soft edge stands on, with no fade. */
function SolidGround({
  screenClassName,
  groundToken,
}: Pick<HeaderScroll, "screenClassName" | "groundToken">): ReactNode {
  const color = useScreenGround(screenClassName, groundToken);

  return (
    <View
      className="flex-1 bg-background"
      // No key at all without a colour: an undefined one would win over the class.
      style={color === undefined ? undefined : { backgroundColor: color }}
      testID="scroll-header-solid"
    />
  );
}

/**
 * The header of a floating `ScreenLayout`: a band that fades in as content scrolls under it, a blur
 * ended by a hairline or a soft edge, and a title that arrives with it over the row.
 */
export function ScrollHeader({
  title,
  titleAccessibilityLabel,
  titleTestID,
  onTitlePress,
  onTitleArrivedChange,
  titleArrivalOffset = 0,
  headerEdge,
  children,
}: ScrollHeaderProps): ReactNode {
  const ui = useUi("ScrollHeader");
  const { pressHaptics, BlurView, pressScale, onError } = ui;
  const isSoft = (headerEdge ?? ui.headerEdge) === "soft";
  const { dimClassName, dimProps } = usePressDim();
  const scroll = useContext(HeaderScrollContext);
  if (scroll === null) {
    throw new Error(
      'ScrollHeader is used outside a floating ScreenLayout header. Pass it as the header of a ScreenLayout with headerMode="floating".',
    );
  }
  if (BlurView === undefined) {
    throw new Error(
      'ScrollHeader needs the app\'s expo-blur. Pass `import * as Blur from "expo-blur"` to UiProvider as blur.',
    );
  }

  if (!Number.isFinite(titleArrivalOffset) || titleArrivalOffset < 0) {
    throw new Error(
      `ScrollHeader's titleArrivalOffset is ${String(titleArrivalOffset)}. Pass the scroll at which the title starts to arrive: a finite number of points, 0 or more.`,
    );
  }

  const { offset, insets, screenClassName, groundToken } = scroll;
  const colorScheme = usePaintedScheme();
  const isTransparencyReduced = useReduceTransparency();
  const isMotionReduced = useReduceMotion();
  const [hasTitleArrived, setHasTitleArrived] = useState(false);
  const { rowRef, measureRow, clearance } = useTitleClearance();
  const toldArrived = useRef(false);
  const arrivalListener = useRef(onTitleArrivedChange);

  useAnimatedReaction(
    () => offset.get() >= titleArrivalOffset + TITLE_THRESHOLD,
    (hasArrived, hadArrived) => {
      if (hasArrived !== hadArrived) {
        scheduleOnRN(setHasTitleArrived, hasArrived);
      }
    },
  );

  // A view of the row can add a button from its own state, which renders no header: read the row
  // again before the title shows.
  useAnimatedReaction(
    () => offset.get() > titleArrivalOffset,
    (isArriving, wasArriving) => {
      if (isArriving && !wasArriving) {
        scheduleOnRN(measureRow);
      }
    },
  );

  // Only a change is told, and the title starts away. `onTitleArrivedChange` leaves the props with
  // the title, so a removed title tells the callback it had. The header has settled by then, so a
  // throw from the app's callback goes to `onError` (ADR 0007).
  const hasTitle = title !== undefined;
  const isTitleHeld = hasTitle && hasTitleArrived;
  useEffect(() => {
    if (hasTitle) {
      arrivalListener.current = onTitleArrivedChange;
    }
    if (isTitleHeld === toldArrived.current) {
      return;
    }
    toldArrived.current = isTitleHeld;
    try {
      arrivalListener.current?.(isTitleHeld);
    } catch (thrown) {
      reportThrow(onError, thrown, TITLE_ARRIVED_OPERATION);
    }
  }, [hasTitle, isTitleHeld, onTitleArrivedChange, onError]);

  // The blur stays static under a fading parent: an animated `intensity` redraws it every frame.
  const bandStyle = useAnimatedStyle(() => ({
    opacity: interpolate(offset.get(), [0, BAND_DISTANCE], [0, 1], Extrapolation.CLAMP),
  }));

  const titleStyle = useAnimatedStyle(() => {
    const arrived = interpolate(
      offset.get(),
      [titleArrivalOffset, titleArrivalOffset + TITLE_DISTANCE],
      [0, 1],
      Extrapolation.CLAMP,
    );
    const rise = isMotionReduced ? 0 : (1 - arrived) * TITLE_RISE;
    return { opacity: arrived, transform: [{ translateY: rise }] };
  });

  const handleTitlePress = () => {
    pressHaptics.light();
    onTitlePress?.();
  };

  const spokenTitle =
    titleAccessibilityLabel === undefined ? {} : { accessibilityLabel: titleAccessibilityLabel };
  const titleId = titleTestID === undefined ? {} : { testID: titleTestID };

  // The label speaks on the button when there is one, else on the text, which is then the heading.
  const titleText = (spoken: {
    accessibilityLabel?: string;
    accessibilityRole?: "header";
    testID?: string;
  }) => (
    <Typography
      type="body-sm"
      color="muted"
      weight="semibold"
      numberOfLines={1}
      maxFontSizeMultiplier={TITLE_MAX_FONT_SCALE}
      {...spoken}>
      {title}
    </Typography>
  );

  return (
    <View pointerEvents="box-none">
      {/* The layout insets this node from the screen's edges, so the band climbs out by as much to
          reach the top and the sides of the screen, or of the sheet. */}
      <Animated.View
        pointerEvents="none"
        style={[{ ...FILL, top: -insets.top, left: -insets.left, right: -insets.right }, bandStyle]}
        testID="scroll-header-band">
        {isSoft && !isTransparencyReduced ? (
          <SoftEdge screenClassName={screenClassName} groundToken={groundToken} />
        ) : (
          <>
            {isTransparencyReduced ? (
              <SolidGround screenClassName={screenClassName} groundToken={groundToken} />
            ) : (
              <BlurView intensity={BLUR_INTENSITY} tint={colorScheme} style={FILL} />
            )}
            <View
              className="absolute inset-x-0 bottom-0 h-px bg-border"
              testID="scroll-header-hairline"
            />
          </>
        )}
      </Animated.View>

      <View ref={rowRef} onLayout={measureRow} pointerEvents="box-none" testID="scroll-header-row">
        {children}
      </View>

      {/* Over the row, never in it: centred on the frame, and clear of each edge by 60 pt, past a
          44 pt button and the 8 pt on either side of it, or by more where the row reaches further. */}
      {title === undefined ? null : (
        <Animated.View
          pointerEvents={hasTitleArrived ? "box-none" : "none"}
          accessibilityElementsHidden={!hasTitleArrived}
          className={
            cn(
              "absolute inset-y-0 items-center justify-center",
              clearance === undefined && "inset-x-15",
            ) || ""
          }
          style={[
            clearance === undefined ? undefined : { left: clearance, right: clearance },
            titleStyle,
          ]}
          testID="scroll-header-title">
          {onTitlePress === undefined ? (
            titleText({ ...spokenTitle, ...titleId, accessibilityRole: "header" })
          ) : (
            <PressableFeedback
              className={cn("min-h-11 min-w-11 items-center justify-center", dimClassName) || ""}
              {...appPressProps(pressScale)}
              {...dimProps}
              onPress={handleTitlePress}
              accessibilityRole="button"
              {...spokenTitle}
              {...titleId}>
              {titleText({})}
            </PressableFeedback>
          )}
        </Animated.View>
      )}
    </View>
  );
}
