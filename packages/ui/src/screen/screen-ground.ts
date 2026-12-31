import { cn, colorKit } from "heroui-native";
import { useResolveClassNames } from "uniwind";

import { PaintedColor, usePaletteColor } from "#src/palette/use-palette-color.ts";
import type { PaletteToken } from "#src/palette/use-palette-color.ts";

/** The colour a sheet's chrome stands on without a `className`: the one `useBarOptions` paints it in. */
export const SHEET_GROUND: PaletteToken = "--color-overlay";

/**
 * The colour a screen's chrome stands on: the one the screen's `className` paints, or `token`'s
 * where that is clear, as over a drawing. It comes back whole: a see-through ground would let
 * content through behind the chrome.
 */
export function useScreenGround(
  screenClassName: string | undefined,
  token: PaletteToken,
): string | undefined {
  const { backgroundColor } = useResolveClassNames(cn(screenClassName));
  const own = PaintedColor.parse(backgroundColor);
  const theme = usePaletteColor(token);
  const isClear = own === undefined || own === "transparent" || colorKit.getAlpha(own) === 0;
  const color = isClear ? theme : own;
  return color === undefined ? undefined : colorKit.setAlpha(color, 1).hex();
}
