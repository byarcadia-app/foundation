import { useScreenScroll } from "#src/screen/screen-scroll.ts";
import { settingsContentClasses } from "#src/settings/settings-sheet.tsx";

import type { AcknowledgementsScrollProps } from "./scroll-props.ts";

/** What a content takes as the scroll view of a `SettingsSheet` with `scrolls: "child"`. */
export function useSheetScroll(): Pick<
  AcknowledgementsScrollProps,
  "onScroll" | "contentContainerStyle" | "contentContainerClassName" | "className"
> {
  const { onScroll, contentContainerStyle, className } = useScreenScroll();

  return {
    onScroll,
    contentContainerStyle,
    contentContainerClassName: settingsContentClasses,
    ...(className === undefined ? {} : { className }),
  };
}
