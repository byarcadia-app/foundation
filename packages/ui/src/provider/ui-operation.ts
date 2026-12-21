import type { HapticsOperation } from "#src/haptics/create-haptics.ts";

/**
 * Every `operation` the Package passes to an `onError`, as `ui.<unit>.<event>`: the export that
 * reports, then the app's callback without `on` (ADR 0007) or the call that failed.
 */
export type UiOperation =
  | HapticsOperation
  | "ui.acknowledgements.load"
  | "ui.reduceMotion.read"
  | "ui.reduceTransparency.read"
  | "ui.scrollHeader.titleArrivedChange"
  | "ui.openMail.unavailable"
  | "ui.openOutside.open"
  | "ui.helpSection.share"
  | "ui.languageRow.open"
  | "ui.swipePager.pageChange"
  | "ui.undoToast.undo"
  | "ui.usageSwitch.turnOn"
  | "ui.usageSwitch.turnOff";
