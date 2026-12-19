import { useScreenScroll } from "#src/screen/screen-scroll.ts";
import { settingsContentClasses } from "#src/settings/settings-sheet.tsx";

import type { AcknowledgementsScrollProps } from "./scroll-props.ts";

/** What a content takes as the scroll view of a `SettingsSheet` with `scrolls: "child"`. */
export function useSheetScroll(): Pick<
  AcknowledgementsScrollProps,
  | "onScroll"
  | "contentContainerStyle"
  | "contentContainerClassName"
  | "contentInsetAdjustmentBehavior"
  | "className"
> {
  const { onScroll, contentContainerStyle, contentInsetAdjustmentBehavior, className } =
    useScreenScroll();

  return {
    onScroll,
    contentContainerStyle,
    contentContainerClassName: settingsContentClasses,
    contentInsetAdjustmentBehavior,
    ...(className === undefined ? {} : { className }),
  };
}
