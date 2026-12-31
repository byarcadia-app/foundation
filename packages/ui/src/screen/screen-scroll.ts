import { createContext, useContext } from "react";
import type { Context } from "react";
import type { LayoutChangeEvent } from "react-native";
import type { ScrollHandlerProcessed } from "react-native-reanimated";

/**
 * What a `scrolls="child"` `ScreenLayout` hands the scroll view it holds, to spread on an
 * `Animated.ScrollView` or `Animated.FlatList`.
 */
export type ScreenScroll = {
  onScroll: ScrollHandlerProcessed;
  /** Returns the offset to rest as another scroll view mounts, which sends no `onScroll`. */
  onLayout: (event: LayoutChangeEvent) => void;
  /** A floating header's measured height and the side insets. */
  contentContainerStyle:
    | { paddingTop?: number; marginLeft?: number; marginRight?: number }
    | undefined;
  /** The shape's padding and the layout's `contentContainerClassName`. */
  contentContainerClassName: string;
  /** `automatic` under a native header, which collapses a large title; `never` elsewhere. */
  contentInsetAdjustmentBehavior: "automatic" | "never";
  /** Room under the content while a toast stands over it. */
  contentInset?: { bottom: number };
  /** Ends the scroll view at the footer's top edge. */
  style?: { marginBottom: number };
  /** The layout's own. */
  className?: string;
  /** The layout's own. */
  testID?: string;
};

export const ScreenScrollContext: Context<ScreenScroll | null> = createContext<ScreenScroll | null>(
  null,
);

/** What a `scrolls="child"` `ScreenLayout` hands its scroll view; it throws anywhere else. */
export function useScreenScroll(): ScreenScroll {
  const value = useContext(ScreenScrollContext);
  if (value === null) {
    throw new Error(
      'useScreenScroll is used outside a ScreenLayout with scrolls="child". Call it in the scroll view a ScreenLayout with scrolls="child" holds.',
    );
  }
  return value;
}
