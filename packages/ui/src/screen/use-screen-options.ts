import { useMemo } from "react";

import { usePaletteColor } from "#src/palette/use-palette-color.ts";

/** The part of expo-router's screen options that draws a screen's background. */
export type ScreenOptions = { contentStyle: { backgroundColor: string | undefined } };

/**
 * The `screenOptions` of the app's `Stack`, which draws the background of each screen: a
 * `ScreenLayout` has no root view to draw it on.
 */
export function useScreenOptions(): ScreenOptions {
  const backgroundColor = usePaletteColor("--color-background");
  return useMemo(() => ({ contentStyle: { backgroundColor } }), [backgroundColor]);
}
