import { useCSSVariable } from "uniwind";
import { z } from "zod";

/** A palette token, such as `--color-accent`. */
export type PaletteToken = `--${string}`;

/** Uniwind flattens a palette colour to a string; a missing token paints nothing, never a guess. */
const Color = z.string().optional().catch(undefined);

/**
 * The value of a palette token, such as `--color-accent`, for a native prop no class reaches: a
 * header's title colour, the tab bar's tint. It follows light and dark; `undefined` for a token
 * the theme does not set.
 */
export function usePaletteColor(token: PaletteToken): string | undefined {
  return Color.parse(useCSSVariable(token));
}

/**
 * The values of several tokens, in their order, for a drawing such as an SVG. `tokens` is a
 * constant list declared once, outside the component: Uniwind hands back stale values for one
 * render when the list changes.
 */
export function usePaletteColors(tokens: readonly PaletteToken[]): (string | undefined)[] {
  return useCSSVariable([...tokens]).map((value) => Color.parse(value));
}
