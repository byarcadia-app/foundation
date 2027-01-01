import { cn } from "heroui-native";
import type { ReactNode } from "react";
import { ScrollView, Text, View } from "react-native";
import type { ScrollViewProps, TextProps, ViewProps } from "react-native";
import Animated from "react-native-reanimated";

import { useStateClearOfToast } from "./clear-state-of-toast.ts";

/** `className` paints the scroll view; `contentContainerClassName` lays the parts out. */
export type ScreenStateProps = ScrollViewProps;

export type ScreenStateDrawingProps = ViewProps;

export type ScreenStateTitleProps = TextProps;

export type ScreenStateDescriptionProps = TextProps;

export type ScreenStateActionsProps = ViewProps;

// React Native's `ScrollView` grows, shrinks and sizes to its content by default, so no flex class
// is needed: it fills a screen, takes its own height in a list and scrolls where the room is less.
function ScreenStateRoot({
  className,
  contentContainerClassName,
  contentContainerStyle,
  contentInset,
  contentInsetAdjustmentBehavior = "automatic",
  children,
  ...props
}: ScreenStateProps): ReactNode {
  const { partsRef, riseStyle, room, onPartsLayout } = useStateClearOfToast(
    contentInsetAdjustmentBehavior === "automatic",
  );

  return (
    <ScrollView
      // iOS insets the content only on the axis it scrolls, so a state that fits stays centred.
      contentInsetAdjustmentBehavior={contentInsetAdjustmentBehavior}
      contentInset={
        room > 0
          ? { ...contentInset, bottom: Math.max(room, contentInset?.bottom ?? 0) }
          : contentInset
      }
      alwaysBounceVertical={false}
      // Under a search field, the first tap on an action acts rather than only hiding the keyboard.
      keyboardShouldPersistTaps="handled"
      {...props}
      className={cn(className) || ""}
      contentContainerClassName="grow">
      {/* Reanimated moves no content view of a scroll view, so the parts stand in one of their own. */}
      <Animated.View
        ref={partsRef}
        className={
          cn("grow items-center justify-center gap-4 p-6", contentContainerClassName) || ""
        }
        style={[contentContainerStyle, riseStyle]}
        onLayout={onPartsLayout}>
        {children}
      </Animated.View>
    </ScrollView>
  );
}

function Drawing({ className, ...props }: ScreenStateDrawingProps): ReactNode {
  return (
    <View {...props} accessibilityElementsHidden className={cn("items-center", className) || ""} />
  );
}

function Title({ className, ...props }: ScreenStateTitleProps): ReactNode {
  return (
    <Text
      // At the AX sizes the body's ramp makes a title so large that iOS breaks a word in two.
      dynamicTypeRamp="title2"
      {...props}
      accessibilityRole="header"
      className={
        cn("text-center text-2xl leading-[30px] font-semibold text-foreground", className) || ""
      }
    />
  );
}

function Description({ className, ...props }: ScreenStateDescriptionProps): ReactNode {
  return (
    <Text
      {...props}
      className={cn("max-w-80 text-center text-[17px] leading-6 text-muted", className) || ""}
    />
  );
}

function Actions({ className, ...props }: ScreenStateActionsProps): ReactNode {
  return <View {...props} className={cn("items-center gap-3", className) || ""} />;
}

/**
 * The look of a Screen State, such as empty or failed, from the app's own parts. It goes in a
 * screen's `ScreenLayout`, which takes the insets, or in a part of one, such as a list's
 * `ListEmptyComponent`, and it scrolls where its content is taller than its room.
 */
export const ScreenState: ((props: ScreenStateProps) => ReactNode) & {
  /** VoiceOver skips the drawing and everything in it. */
  Drawing: (props: ScreenStateDrawingProps) => ReactNode;
  /** VoiceOver reads the title as a heading. */
  Title: (props: ScreenStateTitleProps) => ReactNode;
  Description: (props: ScreenStateDescriptionProps) => ReactNode;
  /** The app's buttons, stacked and centred. */
  Actions: (props: ScreenStateActionsProps) => ReactNode;
} = Object.assign(ScreenStateRoot, { Drawing, Title, Description, Actions });
