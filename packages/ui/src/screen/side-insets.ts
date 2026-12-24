import { useMemo, useState } from "react";
import { useWindowDimensions } from "react-native";
import type { LayoutChangeEvent } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

/** How far a slot stands in from each side of the screen. */
export type SideInsets = { left: number; right: number };

const NO_SIDE_INSETS: SideInsets = { left: 0, right: 0 };

/** The clock and the Dynamic Island of the folded iPhone Duo end above this line of the window. */
const SIDE_COLUMN_FOOT = 230;

type ScreenSides = {
  /** What each slot stands in by from the screen's sides. */
  sideInsets: SideInsets;
  /** For a view as large as the screen: set only where that size decides the insets. */
  onScreenLayout: ((event: LayoutChangeEvent) => void) | undefined;
};

/**
 * A full screen takes the window's side insets; a sheet, its own overlap with them. iOS centres a
 * sheet in the window, and React Native's measure cannot see where iOS presents it, so the sheet's
 * edges and its top come from its last laid-out size. The README has the why.
 */
export function useSideInsets(isSheet: boolean): ScreenSides {
  const { left, right, bottom } = useSafeAreaInsets();
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const [sheet, setSheet] = useState<{ width: number; height: number } | null>(null);

  const onScreenLayout = isSheet
    ? (event: LayoutChangeEvent) => {
        const { width, height } = event.nativeEvent.layout;
        setSheet((previous) =>
          previous?.width === width && previous.height === height ? previous : { width, height },
        );
      }
    : undefined;

  const sideInsets = useMemo(() => {
    if (!isSheet) {
      return { left, right };
    }
    // A sheet stands on the window's foot, or for a fitted one above the home indicator.
    if (sheet === null || windowHeight - bottom - sheet.height >= SIDE_COLUMN_FOOT) {
      return NO_SIDE_INSETS;
    }
    const margin = (windowWidth - sheet.width) / 2;
    return { left: Math.max(left - margin, 0), right: Math.max(right - margin, 0) };
  }, [isSheet, sheet, left, right, bottom, windowWidth, windowHeight]);

  return { sideInsets, onScreenLayout };
}
