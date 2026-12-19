import { useMemo, useState } from "react";
import { useWindowDimensions } from "react-native";
import type { LayoutChangeEvent } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

/** How far a slot stands in from each side of the screen. */
export type SideInsets = { left: number; right: number };

const NO_SIDE_INSETS: SideInsets = { left: 0, right: 0 };

type ScreenSides = {
  /** What each slot stands in by from the screen's sides. */
  sideInsets: SideInsets;
  /** For a view as wide as the screen: set only where that width decides the insets. */
  onScreenLayout: ((event: LayoutChangeEvent) => void) | undefined;
};

/**
 * A full screen takes the window's side insets; a sheet, its own overlap with them. iOS centres a
 * sheet in the window, and React Native's measure cannot see where iOS presents it, so the sheet's
 * edges come from its last laid-out width. The README has the why.
 */
export function useSideInsets(isSheet: boolean): ScreenSides {
  const { left, right } = useSafeAreaInsets();
  const { width: windowWidth } = useWindowDimensions();
  const [sheetWidth, setSheetWidth] = useState<number | null>(null);

  const onScreenLayout = isSheet
    ? (event: LayoutChangeEvent) => {
        setSheetWidth(event.nativeEvent.layout.width);
      }
    : undefined;

  const sideInsets = useMemo(() => {
    if (!isSheet) {
      return { left, right };
    }
    if (sheetWidth === null) {
      return NO_SIDE_INSETS;
    }
    const margin = (windowWidth - sheetWidth) / 2;
    return { left: Math.max(left - margin, 0), right: Math.max(right - margin, 0) };
  }, [isSheet, sheetWidth, left, right, windowWidth]);

  return { sideInsets, onScreenLayout };
}
