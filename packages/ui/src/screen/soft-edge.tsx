import { cn, colorKit } from "heroui-native";
import type { ReactNode } from "react";
import { View } from "react-native";
import { useResolveClassNames } from "uniwind";

import { Color, usePaletteColor } from "#src/palette/use-palette-color.ts";

/** How a `ScrollHeader`'s band ends: at a hairline under a blur, or in a fade with no line. */
export type HeaderEdge = "hairline" | "soft";

/** How far above the header's foot the fade starts: past a sheet's ×, which ends 14 pt above it. */
const FADE_ABOVE = 24;
/** How far below the foot the fade runs, short enough that a line at rest there stays readable. */
const FADE_BELOW = 16;
const FADE_HEIGHT = FADE_ABOVE + FADE_BELOW;
/** Under the solid part by a point, so a foot at a fraction of a pixel shows no seam. */
const OVERLAP = 1;
/** Enough stops that the eased curve shows no band. */
const STEPS = 8;

/** `color` from full to clear, eased at both ends: a straight ramp shows a line where it starts. */
function fadeOf(color: string): string {
  const stops = Array.from({ length: STEPS + 1 }, (_, step) => {
    const way = step / STEPS;
    const alpha = 1 - way * way * (3 - 2 * way);
    return `${colorKit.setAlpha(color, alpha).hex()} ${way * 100}%`;
  });
  return `linear-gradient(to bottom, ${stops.join(", ")})`;
}

/**
 * The soft ground of a header: the screen's own colour behind the row, which fades out across the
 * header's foot. It has no blur, whose own lower edge would be a line.
 */
export function SoftEdge({ screenClassName }: { screenClassName: string | undefined }): ReactNode {
  const { backgroundColor: ownColor } = useResolveClassNames(cn(screenClassName));
  const themeColor = usePaletteColor("--color-background");
  const color = Color.parse(ownColor) ?? themeColor;

  return (
    <>
      <View
        className="absolute inset-x-0 top-0"
        style={{ bottom: FADE_ABOVE - OVERLAP, backgroundColor: color }}
        testID="scroll-header-soft"
      />
      <View
        className="absolute inset-x-0"
        style={{
          bottom: -FADE_BELOW,
          height: FADE_HEIGHT,
          ...(color === undefined ? {} : { experimental_backgroundImage: fadeOf(color) }),
        }}
        testID="scroll-header-fade"
      />
    </>
  );
}
