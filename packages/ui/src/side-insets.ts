import { useMemo, useRef, useState } from "react";
import type { RefObject } from "react";
import { useWindowDimensions } from "react-native";
import type { ViewInstance } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

/** How far a slot stands in from each side of the screen. */
export type SideInsets = { left: number; right: number };

/** Where a frame runs across the window. */
type Span = { x: number; width: number };

const NONE: SideInsets = { left: 0, right: 0 };

type ScreenSides = {
  /** What each slot stands in by from the screen's sides. */
  sideInsets: SideInsets;
  /** For the screen's root, which a sheet measures. */
  rootRef: RefObject<ViewInstance | null>;
  /** For the screen's root: set only where the root's frame decides the insets. */
  onRootLayout: (() => void) | undefined;
};

/**
 * The side insets a screen's slots take. A full screen takes the window's. A sheet takes only its own
 * overlap with them: inside it the hook still reads the window's, though a sheet on a wide window
 * stands far from the status bar. It takes none until its frame is measured.
 */
export function useSideInsets(isSheet: boolean): ScreenSides {
  const { left, right } = useSafeAreaInsets();
  const { width: windowWidth } = useWindowDimensions();
  const rootRef = useRef<ViewInstance>(null);
  const [span, setSpan] = useState<Span | null>(null);

  const measuresRoot = isSheet && (left > 0 || right > 0);
  const onRootLayout = measuresRoot
    ? () => {
        rootRef.current?.measureInWindow((x, _y, width) => {
          setSpan({ x, width });
        });
      }
    : undefined;

  const sideInsets = useMemo(() => {
    if (!isSheet) {
      return { left, right };
    }
    if (!measuresRoot || span === null) {
      return NONE;
    }
    return {
      left: Math.max(left - span.x, 0),
      right: Math.max(span.x + span.width - (windowWidth - right), 0),
    };
  }, [isSheet, measuresRoot, span, left, right, windowWidth]);

  return { sideInsets, rootRef, onRootLayout };
}
