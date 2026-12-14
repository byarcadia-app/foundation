import type { ReactNode } from "react";

import { useScreenScroll } from "#src/screen-scroll.ts";
import {
  SettingsSheet,
  SettingsTitle,
  settingsContentClasses,
} from "#src/settings/settings-sheet.tsx";

import {
  AcknowledgementsContent,
  FeaturedAcknowledgementsContent,
} from "./acknowledgements-content.tsx";
import type {
  AcknowledgementsContentClassNames,
  AcknowledgementsContentProps,
  FeaturedAcknowledgementsContentClassNames,
  FeaturedAcknowledgementsContentProps,
} from "./acknowledgements-content.tsx";
import type { AcknowledgementsSheetProps } from "./labels.ts";

/** The featured screen's parts that take classes, merged over ui's own with HeroUI's `cn`. */
export type FeaturedAcknowledgementsClassNames = FeaturedAcknowledgementsContentClassNames & {
  /** The large title. */
  title?: string | undefined;
};

/** The full list screen's parts that take classes: the content's, and the large title. */
export type AcknowledgementsClassNames = AcknowledgementsContentClassNames & {
  /** The large title. */
  title?: string | undefined;
};

export type AcknowledgementsScreenProps = AcknowledgementsSheetProps &
  Pick<AcknowledgementsContentProps, "acknowledgements" | "note" | "labels" | "onOpenLicence"> & {
    classNames?: AcknowledgementsClassNames;
    /** The large title, such as "Acknowledgements" or "All licences". */
    title: string;
  };

/** The list under the sheet's band, which reads its scroll. */
function SheetList(
  props: Omit<AcknowledgementsContentProps, "onScroll" | "contentContainerStyle">,
): ReactNode {
  const { onScroll, headerReserve } = useScreenScroll();

  return (
    <AcknowledgementsContent
      {...props}
      onScroll={onScroll}
      contentContainerStyle={headerReserve}
      contentContainerClassName={settingsContentClasses}
    />
  );
}

/** Every work that ships inside the app, each row opening its licence. */
export function AcknowledgementsScreen({
  acknowledgements,
  title,
  note,
  labels,
  classNames,
  onOpenLicence,
  ...sheet
}: AcknowledgementsScreenProps): ReactNode {
  return (
    <SettingsSheet {...sheet} scrolls="child" bandTitle={title}>
      <SheetList
        acknowledgements={acknowledgements}
        header={<SettingsTitle title={title} className={classNames?.title} />}
        {...(note === undefined ? {} : { note })}
        labels={labels}
        {...(classNames === undefined ? {} : { classNames })}
        onOpenLicence={onOpenLicence}
      />
    </SettingsSheet>
  );
}

export type FeaturedAcknowledgementsScreenProps = AcknowledgementsSheetProps &
  Pick<
    FeaturedAcknowledgementsContentProps,
    "acknowledgements" | "labels" | "allLabel" | "allNote" | "onOpenLicence" | "onOpenAll"
  > & {
    classNames?: FeaturedAcknowledgementsClassNames;
    /** The large title, such as "Acknowledgements". */
    title: string;
  };

/** The short list under the sheet's band, which reads its scroll. */
function SheetFeatured(
  props: Omit<FeaturedAcknowledgementsContentProps, "onScroll" | "contentContainerStyle">,
): ReactNode {
  const { onScroll, headerReserve } = useScreenScroll();

  return (
    <FeaturedAcknowledgementsContent
      {...props}
      onScroll={onScroll}
      contentContainerStyle={headerReserve}
      contentContainerClassName={settingsContentClasses}
      showsVerticalScrollIndicator={false}
    />
  );
}

/** The few works the app is built on, then the row that opens every licence. */
export function FeaturedAcknowledgementsScreen({
  acknowledgements,
  title,
  labels,
  allLabel,
  allNote,
  onOpenLicence,
  onOpenAll,
  classNames,
  ...sheet
}: FeaturedAcknowledgementsScreenProps): ReactNode {
  return (
    <SettingsSheet {...sheet} scrolls="child" bandTitle={title}>
      <SheetFeatured
        acknowledgements={acknowledgements}
        header={<SettingsTitle title={title} className={classNames?.title} />}
        labels={labels}
        allLabel={allLabel}
        {...(allNote === undefined ? {} : { allNote })}
        {...(classNames === undefined ? {} : { classNames })}
        onOpenLicence={onOpenLicence}
        onOpenAll={onOpenAll}
      />
    </SettingsSheet>
  );
}
