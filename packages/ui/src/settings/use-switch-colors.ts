import { useThemeColor } from "heroui-native";

import { usePaletteColor } from "#src/palette/use-palette-color.ts";
import type { PaletteToken } from "#src/palette/use-palette-color.ts";

/** The colours of a switch that is off, each a palette token, as `usePaletteColor` takes it. */
export type SwitchOffColors = {
  track?: PaletteToken | undefined;
  thumb?: PaletteToken | undefined;
};

/** The colours of a switch that is on, each a palette token, as `usePaletteColor` takes it. */
export type SwitchOnColors = {
  track?: PaletteToken | undefined;
  thumb?: PaletteToken | undefined;
};

/** Read for a part with no token of its own: HeroUI's theme sets it, so Uniwind warns of nothing. */
const UNNAMED: PaletteToken = "--color-default";

/** HeroUI's `Switch` draws its off thumb in this colour, which no theme token sets. */
const OFF_THUMB = "white";

/** The `animation` prop of `Switch` or of its thumb, or no prop, which leaves HeroUI's colours. */
type ColorProps = { animation?: { backgroundColor: { value: [string, string] } } };

/** The colour a token names, or none for a part with no token or one the theme does not set. */
function useTokenColor(token: PaletteToken | undefined): string | undefined {
  const color = usePaletteColor(token ?? UNNAMED);
  return token === undefined ? undefined : color;
}

/** HeroUI takes the off and the on colour together, so the one it draws itself goes along. */
function colorProps(
  off: string | undefined,
  on: string | undefined,
  own: [string, string],
): ColorProps {
  if (off === undefined && on === undefined) {
    return {};
  }
  const value: [string, string] = [off ?? own[0], on ?? own[1]];
  return { animation: { backgroundColor: { value } } };
}

/**
 * The props of HeroUI's `Switch` and of its thumb that draw `offColors` and `onColors`: none for a
 * part with no token in either, or with tokens the theme does not set.
 */
export function useSwitchColors(
  offColors: SwitchOffColors | undefined,
  onColors: SwitchOnColors | undefined,
): { root: ColorProps; thumb: ColorProps } {
  const offTrack = useTokenColor(offColors?.track);
  const offThumb = useTokenColor(offColors?.thumb);
  const onTrack = useTokenColor(onColors?.track);
  const onThumb = useTokenColor(onColors?.thumb);
  const trackOff = useThemeColor("default");
  const trackOn = useThemeColor("accent");
  const thumbOn = useThemeColor("accent-foreground");

  return {
    root: colorProps(offTrack, onTrack, [trackOff, trackOn]),
    thumb: colorProps(offThumb, onThumb, [OFF_THUMB, thumbOn]),
  };
}
