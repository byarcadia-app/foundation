import { createContext } from "react";
import type { SharedValue } from "react-native-reanimated";

/** What a floating `ScreenLayout` gives its `header`. */
export type HeaderScroll = {
  /** The content's vertical scroll offset. */
  offset: SharedValue<number>;
  /** The top inset the layout padded the header with: the status bar's, or none in a sheet. */
  topInset: number;
};

export const HeaderScrollContext = createContext<HeaderScroll | null>(null);
