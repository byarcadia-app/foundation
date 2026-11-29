import { createContext, useContext } from "react";
import type { Context } from "react";
import type { ScrollHandlerProcessed } from "react-native-reanimated";

/** What a `scrolls="child"` `ScreenLayout` hands the scroll view it holds. */
export type ScreenScroll = {
  /** For the `onScroll` of an `Animated.ScrollView` or `Animated.FlatList`. */
  onScroll: ScrollHandlerProcessed;
  /** For its content container: a floating header's measured height, once measured. */
  headerReserve: { paddingTop: number } | undefined;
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
