import { useMemo, useRef, useState } from "react";
import type { RefObject } from "react";
import { useWindowDimensions } from "react-native";
import type { ViewInstance } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

/** How far a slot stands in from each side of the screen. */
export type SideInsets = { left: number; right: number };

/** Where a frame runs across the window. */
type Span = { x: number; width: number };

const NO_SIDE_INSETS: SideInsets = { left: 0, right: 0 };

type ScreenSides = {
  /** What each slot stands in by from the screen's sides. */
  sideInsets: SideInsets;
  /** For the screen's root, which a sheet measures. */
  rootRef: RefObject<ViewInstance | null>;
  /** For the screen's root: set only where the root's frame decides the insets. */
  onRootLayout: (() => void) | undefined;
};

/**
 * A full screen takes the window's side insets; a sheet, its own overlap with them, from its last
 * measured frame, so insets that arrive after its layout still find it. The README has the why.
 */
export function useSideInsets(isSheet: boolean): ScreenSides {
  const { left, right } = useSafeAreaInsets();
  const { width: windowWidth } = useWindowDimensions();
  const rootRef = useRef<ViewInstance>(null);
  const [span, setSpan] = useState<Span | null>(null);

  const onRootLayout = isSheet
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
    if (span === null) {
      return NO_SIDE_INSETS;
    }
    return {
      left: Math.max(left - span.x, 0),
      right: Math.max(span.x + span.width - (windowWidth - right), 0),
    };
  }, [isSheet, span, left, right, windowWidth]);

  return { sideInsets, rootRef, onRootLayout };
}
