import { type Context, createContext } from "react";
import type { SharedValue } from "react-native-reanimated";

import type { PaletteToken } from "#src/palette/use-palette-color.ts";

import type { SideInsets } from "./side-insets.ts";

/** What a floating `ScreenLayout` gives its `header`. */
export type HeaderScroll = {
  /** The content's vertical scroll offset. */
  offset: SharedValue<number>;
  /**
   * How far the layout insets the header from the screen's edges: the status bar's top inset, or
   * none in a sheet, and the side insets, or a sheet's own overlap with them.
   */
  insets: SideInsets & { top: number };
  /** The layout's `className`, whose background a soft or a solid band stands on. */
  screenClassName: string | undefined;
  /** The ground of the layout's shape, which such a band stands on without that background. */
  groundToken: PaletteToken;
};

export const HeaderScrollContext: Context<HeaderScroll | null> = createContext<HeaderScroll | null>(
  null,
);
