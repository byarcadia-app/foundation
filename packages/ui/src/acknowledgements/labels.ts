import type { SettingsSheetProps } from "#src/settings/settings-sheet.tsx";

import type { Acknowledgement } from "./schema.ts";

/** The app's words for a work, which every Acknowledgements screen shows. */
export type AcknowledgementsLabels = {
  /** A work's credit, such as "© Meta Platforms, Inc. · MIT"; a work that names nobody shows its licence alone. */
  credit: (holder: string, licence: string) => string;
  /** A work's versions, such as "Versions 0.81.0, 0.83.2", in the app's plural. */
  versions: (versions: readonly string[]) => string;
};

/** The sheet an Acknowledgements screen draws its content in, as `SettingsSheet` takes it. */
export type AcknowledgementsSheetProps = Pick<
  SettingsSheetProps,
  "closeLabel" | "onClose" | "backLabel"
>;

export function creditOf(
  { holder, licence }: Acknowledgement,
  labels: AcknowledgementsLabels,
): string {
  return holder === null ? licence : labels.credit(holder, licence);
}

/** The work's versions, or `undefined` for a work that ships as a file and has none. */
export function versionsOf(
  { versions }: Acknowledgement,
  labels: AcknowledgementsLabels,
): string | undefined {
  return versions.length === 0 ? undefined : labels.versions(versions);
}
