import type { ReactNode } from "react";

import { SettingsSheet, SettingsTitle } from "#src/settings/settings-sheet.tsx";

import type { AcknowledgementsSheetProps } from "./labels.ts";
import { LicenceContent, useLicence } from "./licence-content.tsx";
import type { LicenceContentClassNames, LicenceContentProps } from "./licence-content.tsx";
import { useSheetScroll } from "./use-sheet-scroll.ts";

/** The licence screen's parts that take classes: the content's, and the large title. */
export type LicenceClassNames = LicenceContentClassNames & {
  /** The large title. */
  title?: string | undefined;
};

export type LicenceScreenProps = AcknowledgementsSheetProps &
  Pick<LicenceContentProps, "acknowledgements" | "entry" | "labels" | "standardNote"> & {
    classNames?: LicenceClassNames;
    /**
     * In place of the screen once the list holds no work at `entry`, such as expo-router's
     * `Redirect` to the list; an empty sheet without it.
     */
    notFound?: ReactNode;
  };

/** The licence under the sheet's band, which reads its scroll. */
function SheetLicence(
  props: Omit<LicenceContentProps, "onScroll" | "contentContainerStyle">,
): ReactNode {
  const scroll = useSheetScroll();

  return <LicenceContent {...props} {...scroll} showsVerticalScrollIndicator={false} />;
}

/**
 * One work's full licence text. Each paragraph is its own selectable text, so a long press offers
 * iOS's Copy for that paragraph.
 */
export function LicenceScreen({
  acknowledgements,
  entry,
  labels,
  standardNote,
  notFound,
  classNames,
  ...sheet
}: LicenceScreenProps): ReactNode {
  const licence = useLicence(acknowledgements, entry);

  if (licence.status === "missing" && notFound !== undefined) {
    return notFound;
  }

  return (
    <SettingsSheet
      {...sheet}
      scrolls="child"
      {...(licence.status === "found" ? { bandTitle: licence.label } : {})}>
      <SheetLicence
        acknowledgements={acknowledgements}
        entry={entry}
        renderHeader={(name) => <SettingsTitle title={name} className={classNames?.title} />}
        labels={labels}
        standardNote={standardNote}
        {...(classNames === undefined ? {} : { classNames })}
      />
    </SettingsSheet>
  );
}
