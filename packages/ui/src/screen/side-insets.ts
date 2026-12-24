import { useEffect, useMemo, useState } from "react";
import { useWindowDimensions } from "react-native";
import type { LayoutChangeEvent } from "react-native";
import { KeyboardEvents } from "react-native-keyboard-controller";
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

/** The height of the keyboard while it is up, else 0; followed only when `isFollowed`. */
function useKeyboardHeight(isFollowed: boolean): number {
  const [height, setHeight] = useState(0);

  useEffect(() => {
    if (!isFollowed) {
      return undefined;
    }
    const shown = KeyboardEvents.addListener("keyboardWillShow", (event) => {
      setHeight(event.height);
    });
    const hidden = KeyboardEvents.addListener("keyboardWillHide", () => {
      setHeight(0);
    });
    return () => {
      shown.remove();
      hidden.remove();
    };
  }, [isFollowed]);

  return height;
}

/**
 * A full screen takes the window's side insets; a sheet, its own overlap with them. iOS centres a
 * sheet in the window, and React Native's measure cannot see where iOS presents it, so the sheet's
 * edges and its top come from its last laid-out size.
 */
export function useSideInsets(isSheet: boolean): ScreenSides {
  const { left, right, bottom } = useSafeAreaInsets();
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const keyboardHeight = useKeyboardHeight(isSheet);
  const [sheetSize, setSheetSize] = useState<{ width: number; height: number } | null>(null);

  const onScreenLayout = isSheet
    ? (event: LayoutChangeEvent) => {
        const { width, height } = event.nativeEvent.layout;
        setSheetSize((previous) =>
          previous?.width === width && previous.height === height ? previous : { width, height },
        );
      }
    : undefined;

  const sideInsets = useMemo(() => {
    if (!isSheet) {
      return { left, right };
    }
    if (sheetSize === null) {
      return NO_SIDE_INSETS;
    }
    // A fitted sheet's view ends above the home indicator, and the keyboard lifts it. Reckoned so,
    // any other sheet's top comes out too high at worst, which keeps its padding.
    const top = windowHeight - Math.max(bottom, keyboardHeight) - sheetSize.height;
    // The column is on one side alone: a phone on its side insets both and has none.
    const hasColumn = (left === 0) !== (right === 0);
    if (hasColumn && top >= SIDE_COLUMN_FOOT) {
      return NO_SIDE_INSETS;
    }
    const margin = (windowWidth - sheetSize.width) / 2;
    return { left: Math.max(left - margin, 0), right: Math.max(right - margin, 0) };
  }, [isSheet, sheetSize, keyboardHeight, left, right, bottom, windowWidth, windowHeight]);

  return { sideInsets, onScreenLayout };
}
