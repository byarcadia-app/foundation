import { useThemeColor } from "heroui-native";

import { usePaletteColor } from "#src/palette/use-palette-color.ts";
import type { PaletteToken } from "#src/palette/use-palette-color.ts";

/** The colours of a switch that is off, each a palette token, as `usePaletteColor` takes it. */
export type SwitchOffColors = {
  track?: PaletteToken | undefined;
  thumb?: PaletteToken | undefined;
};

/** Read for a part with no token of its own: HeroUI's theme sets it, so Uniwind warns of nothing. */
const UNNAMED: PaletteToken = "--color-default";

/** The `animation` prop of `Switch` or of its thumb, or no prop, which leaves HeroUI's colours. */
type ColorProps = { animation?: { backgroundColor: { value: [string, string] } } };

/** HeroUI takes the off and the on colour together, so the on colour it draws goes along. */
function colorProps(off: string | undefined, on: string): ColorProps {
  if (off === undefined) {
    return {};
  }
  const value: [string, string] = [off, on];
  return { animation: { backgroundColor: { value } } };
}

/**
 * The props of HeroUI's `Switch` and of its thumb that draw `offColors`: none for a part with no
 * token, or with one the theme does not set.
 */
export function useOffColorProps(offColors: SwitchOffColors | undefined): {
  track: ColorProps;
  thumb: ColorProps;
} {
  const track = usePaletteColor(offColors?.track ?? UNNAMED);
  const thumb = usePaletteColor(offColors?.thumb ?? UNNAMED);
  const onTrack = useThemeColor("accent");
  const onThumb = useThemeColor("accent-foreground");

  return {
    track: colorProps(offColors?.track === undefined ? undefined : track, onTrack),
    thumb: colorProps(offColors?.thumb === undefined ? undefined : thumb, onThumb),
  };
}
