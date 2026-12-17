import type { ScrollViewProps } from "react-native";

import type { ScreenScroll } from "#src/screen/screen-scroll.ts";

/** What an app's frame passes to the scroll view an Acknowledgements content renders. */
export type AcknowledgementsScrollProps = Pick<
  ScrollViewProps,
  | "contentContainerStyle"
  | "contentInsetAdjustmentBehavior"
  | "scrollEventThrottle"
  | "showsVerticalScrollIndicator"
  | "testID"
> & {
  /** A plain handler, or a Reanimated one, such as `useScreenScroll()`'s. */
  onScroll?: ScrollViewProps["onScroll"] | ScreenScroll["onScroll"];
  /** The content container's classes: the frame's gutter, top gap and bottom inset. */
  contentContainerClassName?: string;
};
