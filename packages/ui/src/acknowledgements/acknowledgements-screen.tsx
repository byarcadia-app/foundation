import { Separator } from "heroui-native";
import { useMemo } from "react";
import type { ReactNode } from "react";
import { Text, View } from "react-native";
import Animated from "react-native-reanimated";

import { useScreenScroll } from "#src/screen-scroll.ts";
import { SettingsRow, SettingsSection } from "#src/settings/settings-section.tsx";
import {
  SettingsSheet,
  SettingsTitle,
  settingsContentClasses,
} from "#src/settings/settings-sheet.tsx";
import { useLargeTitle } from "#src/settings/sheet-band.tsx";

import { useAcknowledgements } from "./create-acknowledgements.ts";
import type { AcknowledgementsSource } from "./create-acknowledgements.ts";
import { creditOf, versionsOf } from "./labels.ts";
import type { AcknowledgementsLabels, AcknowledgementsSheetProps } from "./labels.ts";
import type { Acknowledgement } from "./schema.ts";
import { featuredOf, labelOf, repeatedNames } from "./works.ts";

export type AcknowledgementsScreenProps = AcknowledgementsSheetProps & {
  /** The app's list, from `createAcknowledgements`. */
  acknowledgements: AcknowledgementsSource;
  /** The large title, such as "Acknowledgements" or "All licences". */
  title: string;
  /** Under the list, such as what a row opens. */
  note?: string;
  labels: AcknowledgementsLabels;
  /** A row's tap, with the `entry` param `LicenceScreen` reads back, such as `router.navigate`'s. */
  onOpenLicence: (entry: string) => void;
};

/** The rows are one card: the list is too long for a `ListGroup`, so each row draws its part of it. */
const SLICE = {
  only: "overflow-hidden rounded-2xl bg-surface",
  first: "overflow-hidden rounded-t-2xl bg-surface",
  middle: "bg-surface",
  last: "overflow-hidden rounded-b-2xl bg-surface",
} as const;

function sliceOf(index: number, last: number): keyof typeof SLICE {
  if (last === 0) {
    return "only";
  }
  if (index === 0) {
    return "first";
  }
  return index === last ? "last" : "middle";
}

function RowSeparator(): ReactNode {
  return (
    <View className="bg-surface">
      <Separator />
    </View>
  );
}

function Note({ text }: { text: string }): ReactNode {
  return <Text className="px-4 pt-1.5 text-[13px] leading-[18px] text-muted">{text}</Text>;
}

type WorkRowProps = {
  label: string;
  work: Acknowledgement;
  index: number;
  labels: AcknowledgementsLabels;
  /** Whether the row names its versions, for a name the list holds more than once. */
  hasVersions: boolean;
  onOpenLicence: (entry: string) => void;
};

/** A work's row: the name a person knows it by, its credit and, where it helps, its versions. */
function WorkRow({
  label,
  work,
  index,
  labels,
  hasVersions,
  onOpenLicence,
}: WorkRowProps): ReactNode {
  const lines = [creditOf(work, labels), hasVersions ? versionsOf(work, labels) : undefined].filter(
    (line) => line !== undefined,
  );

  return (
    <SettingsRow
      title={label}
      subtitle={lines.join("\n")}
      suffix="push"
      accessibilityLabel={[label, ...lines].join(", ")}
      onPress={() => {
        onOpenLicence(String(index));
      }}
    />
  );
}

type LicenceListProps = Omit<AcknowledgementsScreenProps, keyof AcknowledgementsSheetProps>;

/** Every work, in the scroll view the sheet's band reads. */
function LicenceList({
  acknowledgements,
  title,
  note,
  labels,
  onOpenLicence,
}: LicenceListProps): ReactNode {
  const list = useAcknowledgements(acknowledgements);
  const { onScroll, headerReserve } = useScreenScroll();
  const { onParentLayout } = useLargeTitle();
  const works = useMemo(() => list?.works ?? [], [list]);
  const repeated = useMemo(() => repeatedNames(works), [works]);
  const last = works.length - 1;

  return (
    <Animated.FlatList
      onScroll={onScroll}
      contentContainerStyle={headerReserve}
      contentContainerClassName={settingsContentClasses}
      data={works}
      keyExtractor={(work: Acknowledgement, index: number) => `${work.name}@${index}`}
      ListHeaderComponent={
        <View
          className="pb-3.5"
          {...(onParentLayout === undefined ? {} : { onLayout: onParentLayout })}>
          <SettingsTitle title={title} />
        </View>
      }
      ListFooterComponent={
        list === undefined || note === undefined ? undefined : <Note text={note} />
      }
      ItemSeparatorComponent={RowSeparator}
      renderItem={({ item, index }: { item: Acknowledgement; index: number }) => (
        <View className={SLICE[sliceOf(index, last)]}>
          <WorkRow
            label={labelOf(acknowledgements.featured, item.name)}
            work={item}
            index={index}
            labels={labels}
            hasVersions={repeated.has(item.name)}
            onOpenLicence={onOpenLicence}
          />
        </View>
      )}
    />
  );
}

/** Every work that ships inside the app, each row opening its licence. */
export function AcknowledgementsScreen({
  acknowledgements,
  title,
  note,
  labels,
  onOpenLicence,
  ...sheet
}: AcknowledgementsScreenProps): ReactNode {
  return (
    <SettingsSheet {...sheet} scrolls="child" bandTitle={title}>
      <LicenceList
        acknowledgements={acknowledgements}
        title={title}
        {...(note === undefined ? {} : { note })}
        labels={labels}
        onOpenLicence={onOpenLicence}
      />
    </SettingsSheet>
  );
}

export type FeaturedAcknowledgementsScreenProps = AcknowledgementsSheetProps & {
  /** The app's list, from `createAcknowledgements`, with its `featured` works. */
  acknowledgements: AcknowledgementsSource;
  /** The large title, such as "Acknowledgements". */
  title: string;
  labels: AcknowledgementsLabels;
  /** The row that opens every licence, such as "All licences (512)". */
  allLabel: (count: number) => string;
  /** Under the row that opens every licence. */
  allNote?: string;
  /** A featured row's tap, with the `entry` param `LicenceScreen` reads back. */
  onOpenLicence: (entry: string) => void;
  /** The tap on the row that opens every licence, such as to an `AcknowledgementsScreen`. */
  onOpenAll: () => void;
};

/** The few works the app is built on, then the row that opens every licence. */
export function FeaturedAcknowledgementsScreen({
  acknowledgements,
  title,
  labels,
  allLabel,
  allNote,
  onOpenLicence,
  onOpenAll,
  ...sheet
}: FeaturedAcknowledgementsScreenProps): ReactNode {
  const list = useAcknowledgements(acknowledgements);
  const featured = useMemo(
    () => featuredOf(acknowledgements.featured, list?.works ?? []),
    [acknowledgements.featured, list],
  );

  return (
    <SettingsSheet {...sheet} title={title} gap="22">
      {list === undefined ? null : (
        <>
          {featured.length === 0 ? null : (
            <SettingsSection>
              {featured.map(({ label, work, index }) => (
                <WorkRow
                  key={work.name}
                  label={label}
                  work={work}
                  index={index}
                  labels={labels}
                  hasVersions={false}
                  onOpenLicence={onOpenLicence}
                />
              ))}
            </SettingsSection>
          )}
          <SettingsSection {...(allNote === undefined ? {} : { note: allNote })}>
            <SettingsRow title={allLabel(list.works.length)} suffix="push" onPress={onOpenAll} />
          </SettingsSection>
        </>
      )}
    </SettingsSheet>
  );
}
