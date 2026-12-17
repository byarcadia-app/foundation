import type { HapticsOperation } from "./haptics/create-haptics.ts";

/**
 * Every `operation` the Package passes to an `onError`, as `ui.<unit>.<event>`: the export that
 * reports, then what failed. An app's `Operation` union includes it whole.
 */
export type UiOperation =
  | HapticsOperation
  | "ui.acknowledgements.load"
  | "ui.reduceMotion.read"
  | "ui.reduceTransparency.read"
  | "ui.scrollHeader.onTitleArrivedChange"
  | "ui.openMail.onUnavailable"
  | "ui.openOutside.open"
  | "ui.helpSection.share"
  | "ui.usageSwitch.turnOn"
  | "ui.usageSwitch.turnOff";
