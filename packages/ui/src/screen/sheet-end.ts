import { useCallback, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useWindowDimensions } from "react-native";
import type { ViewInstance } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { boxOf } from "#src/feedback/toast/use-toast-anchor.ts";
import type { SheetEnd } from "#src/feedback/toast/use-toast-anchor.ts";

import { TALLEST_SHEET_TOP } from "./fitted-sheet.ts";

/** How far iOS 26 and later float a sheet from the window's sides and bottom. */
const FLOAT = 8;

/** The view of react-native-screens that iOS gives the size of the sheet. */
const SHEET_SCREEN = /^RN:RNS\w*Screen$/;

type Frame = { width: number; height: number; isFitted: boolean };

/**
 * Whether iOS fits the sheet that `view` stands in to its content: what the sheet holds then ends
 * short of the sheet, or beyond it, and in any other sheet ends with it.
 */
function isInFittedSheet(view: ViewInstance): boolean {
  // An app's test can hand a ref with a box and no tree.
  if (!("parentElement" in view)) {
    return false;
  }
  let held: Pick<ViewInstance, "getBoundingClientRect"> = view;
  let screen = view.parentElement;
  while (screen !== null && !SHEET_SCREEN.test(screen.tagName)) {
    held = screen;
    screen = screen.parentElement;
  }
  const gap =
    screen === null
      ? 0
      : screen.getBoundingClientRect().bottom - held.getBoundingClientRect().bottom;
  return Math.abs(gap) > 1;
}

type ScreenSheetEnd = {
  sheetEnd: SheetEnd;
  isFitted: boolean;
  /** For the view of `sheetEnd`, which spans the screen. */
  onSheetLayout: () => void;
};

/**
 * Where the end of a screen in a sheet stands in the window, in a sheet iOS fits to the screen's
 * content or in one the screen fills. `floats` says whether iOS floats a sheet, as Liquid Glass does.
 */
export function useSheetEnd(floats: boolean): ScreenSheetEnd {
  const { top, bottom } = useSafeAreaInsets();
  const window = useWindowDimensions();
  const view = useRef<ViewInstance>(null);
  const [frame, setFrame] = useState<Frame>();

  const onSheetLayout = useCallback(() => {
    const sheet = view.current;
    const box = boxOf(sheet);
    if (sheet === null || box === null) {
      return;
    }
    const { width, height } = box;
    setFrame((last) => {
      // As iOS resizes a fitted sheet, its content can end where the sheet ended a moment before.
      const isFitted = last?.isFitted === true || isInFittedSheet(sheet);
      return last?.width === width && last.height === height && last.isFitted === isFitted
        ? last
        : { width, height, isFitted };
    });
  }, []);
  useLayoutEffect(onSheetLayout, [onSheetLayout]);

  const isFitted = frame?.isFitted === true;
  const sheetEnd = useMemo<SheetEnd>(() => {
    const height = frame?.height;
    if (frame?.isFitted !== true) {
      return { view, height, below: 0, scale: 1 };
    }
    const tallest = window.height - Math.max(top, TALLEST_SHEET_TOP);
    const below = Math.min(bottom, tallest - frame.height);
    // iOS docks a sheet that leaves less than a float above and below it.
    const isFloating = floats && frame.height + bottom + 2 * FLOAT < tallest;
    if (!isFloating) {
      return { view, height, below, scale: 1 };
    }
    const scale = Math.min((window.width - 2 * FLOAT) / frame.width, 1);
    return { view, height, below: FLOAT + below * scale, scale };
  }, [frame, floats, top, bottom, window.width, window.height]);

  return { sheetEnd, isFitted, onSheetLayout };
}
