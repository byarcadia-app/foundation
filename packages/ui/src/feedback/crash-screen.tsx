import type { ReactNode } from "react";
import { Pressable, ScrollView, Text } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import type { Edge } from "react-native-safe-area-context";
import { withUniwind } from "uniwind";

/** A third-party view: Uniwind's wrap turns `className` into `style`. */
const StyledSafeAreaView = withUniwind(SafeAreaView);

/** The scroll view takes the top and bottom edges natively, on the axis it scrolls. */
const SIDE_EDGES: readonly Edge[] = ["left", "right"];

export type CrashScreenProps = {
  title: string;
  message: string;
  /** A button that tries again, such as an error boundary's `retry`; none where a retry fails the same way. */
  retry?: {
    label: string;
    onPress: () => void;
  };
};

/**
 * A screen in place of the app, such as a root error boundary's or a failed migration's. It reads
 * no provider, since none may stand above it: native views, colours from the theme's tokens. It
 * stays clear of the safe area and scrolls at accessibility text sizes.
 */
export function CrashScreen({ title, message, retry }: CrashScreenProps): ReactNode {
  return (
    <StyledSafeAreaView className="flex-1 bg-background" edges={SIDE_EDGES}>
      <ScrollView
        className="flex-1"
        contentContainerClassName="grow items-center justify-center gap-4 p-6"
        contentInsetAdjustmentBehavior="automatic"
        alwaysBounceVertical={false}>
        <Text
          // At the AX sizes the body's ramp makes a title so large that iOS breaks a word in two.
          dynamicTypeRamp="title2"
          accessibilityRole="header"
          className="text-center text-2xl leading-[30px] font-semibold text-foreground">
          {title}
        </Text>
        <Text className="max-w-80 text-center text-[17px] leading-6 text-muted">{message}</Text>
        {retry === undefined ? null : (
          <Pressable
            accessibilityRole="button"
            onPress={retry.onPress}
            className="min-h-11 items-center justify-center rounded-full bg-accent px-6 active:opacity-70">
            <Text className="text-[17px] font-semibold text-accent-foreground">{retry.label}</Text>
          </Pressable>
        )}
      </ScrollView>
    </StyledSafeAreaView>
  );
}
