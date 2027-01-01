import { useState } from "react";
import { useWindowDimensions } from "react-native";
import type { LayoutChangeEvent } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { NO_SIDE_INSETS, sheetSideInsets, useKeyboardHeight } from "./side-insets.ts";
import type { SideInsets } from "./side-insets.ts";

/** Where the tallest sheet starts on a device with no top inset, such as iPhone Duo. */
export const TALLEST_SHEET_TOP = 8;

/** Layouts the insets cause follow each other within frames; a person changes the content slower. */
const ROUND_MS = 1000;

type SheetLayout = {
  /** When it was laid out, in milliseconds. */
  at: number;
  width: number;
  height: number;
  /** Whether the content stood in from a side in this layout. */
  isInset: boolean;
  /** Whether the height ended at the cap of that moment, short of the content's. */
  isCapped: boolean;
};

type FittedSheet = {
  sideInsets: SideInsets;
  maxHeight: number;
  /** The home indicator's inset, which iOS adds below the frame; 0 while the keyboard covers it. */
  insetBelow: number;
  /** For the view iOS sizes the sheet by. */
  onSheetLayout: (event: LayoutChangeEvent) => void;
};

const hasSides = ({ left, right }: SideInsets): boolean => left > 0 || right > 0;

/** The side insets and the height cap of a sheet as tall as its content. */
export function useFittedSheet(): FittedSheet {
  const { top, right, bottom, left } = useSafeAreaInsets();
  const window = useWindowDimensions();
  const keyboardHeight = useKeyboardHeight(true);
  /** The layouts of one width in the second up to the last one, the newest first. */
  const [layouts, setLayouts] = useState<readonly SheetLayout[]>([]);

  // iOS puts the home indicator's inset below the content it fits, or lifts the sheet by the keyboard.
  const maxHeight =
    window.height - Math.max(top, TALLEST_SHEET_TOP) - Math.max(bottom, keyboardHeight);

  const insetsAt = ({ width, height, isCapped }: SheetLayout): SideInsets =>
    sheetSideInsets({
      // A capped sheet grows with its cap, so it is judged as tall as the cap is now.
      sheet: { width, height: isCapped ? Math.max(height, maxHeight) : height },
      window,
      insets: { left, right, bottom },
      keyboardHeight,
    });

  const [last, ...earlier] = layouts;
  const own = last === undefined ? NO_SIDE_INSETS : insetsAt(last);
  // A picture gets shorter as the insets narrow it, so they can clear the column, go, and be needed
  // again without end. Once a round has come back to a height it had, they stay.
  const needed = earlier.findIndex((layout) => !layout.isInset && hasSides(insetsAt(layout)));
  const open = earlier[needed];
  const isRound =
    last?.isInset === true &&
    earlier
      .slice(needed + 1)
      .some((layout) => layout.isInset && Math.abs(layout.height - last.height) < 1);
  const sideInsets = open !== undefined && isRound && !hasSides(own) ? insetsAt(open) : own;

  const onSheetLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    const at = Date.now();
    const layout = {
      at,
      width,
      height,
      isInset: hasSides(sideInsets),
      isCapped: height >= maxHeight - 1,
    };
    setLayouts((previous) => [
      layout,
      ...previous.filter((past) => past.width === width && at - past.at < ROUND_MS),
    ]);
  };

  return { sideInsets, maxHeight, insetBelow: keyboardHeight > 0 ? 0 : bottom, onSheetLayout };
}
