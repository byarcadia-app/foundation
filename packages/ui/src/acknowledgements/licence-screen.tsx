import type { ReactNode } from "react";
import { Text, View } from "react-native";
import * as z from "zod/mini";

import { SettingsSheet, SettingsTitle } from "#src/settings/settings-sheet.tsx";
import { useLargeTitle } from "#src/settings/sheet-band.tsx";

import { useAcknowledgementsState } from "./create-acknowledgements.ts";
import type { AcknowledgementsSource } from "./create-acknowledgements.ts";
import { creditOf, versionsOf } from "./labels.ts";
import type { AcknowledgementsLabels, AcknowledgementsSheetProps } from "./labels.ts";
import type { Acknowledgement } from "./schema.ts";
import { labelOf, paragraphsOf } from "./works.ts";

export type LicenceScreenProps = AcknowledgementsSheetProps & {
  /** The app's list, from `createAcknowledgements`. */
  acknowledgements: AcknowledgementsSource;
  /** The route's `entry` param, as `onOpenLicence` handed it over; parsed here. */
  entry: string | string[] | undefined;
  labels: AcknowledgementsLabels;
  /**
   * Over the text of a work that ships no copy of its licence, such as "suncalc names the MIT licence
   * but ships no copy of it, so this is the licence's standard text."
   */
  standardNote: (name: string, licence: string) => string;
  /**
   * In place of the screen once the list holds no work at `entry`, such as expo-router's `Redirect`
   * to the list; an empty sheet without it.
   */
  notFound?: ReactNode;
};

const entrySchema = z.string().check(z.regex(/^(0|[1-9]\d*)$/));

/** The large title, the credit and the versions of the work, in the wrapper the band measures. */
function LicenceHead({
  label,
  work,
  labels,
}: {
  label: string;
  work: Acknowledgement;
  labels: AcknowledgementsLabels;
}): ReactNode {
  const { onParentLayout } = useLargeTitle();
  const versions = versionsOf(work, labels);

  return (
    <View className="gap-1" {...(onParentLayout === undefined ? {} : { onLayout: onParentLayout })}>
      <SettingsTitle title={label} />
      <Text className="px-2 text-[15px] leading-5 text-muted">{creditOf(work, labels)}</Text>
      {versions === undefined ? null : (
        <Text className="px-2 text-[15px] leading-5 text-muted">{versions}</Text>
      )}
    </View>
  );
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
  ...sheet
}: LicenceScreenProps): ReactNode {
  const state = useAcknowledgementsState(acknowledgements);
  const parsed = entrySchema.safeParse(entry);
  const list = state.status === "loaded" ? state.acknowledgements : undefined;
  const work = parsed.success ? list?.works[Number(parsed.data)] : undefined;

  if (list !== undefined && work === undefined && notFound !== undefined) {
    return notFound;
  }
  if (work === undefined) {
    return <SettingsSheet {...sheet}>{null}</SettingsSheet>;
  }

  const label = labelOf(acknowledgements.featured, work.name);
  // The schema holds every `text` inside `texts`.
  const text = list?.texts[work.text] ?? "";

  return (
    <SettingsSheet {...sheet} bandTitle={label} gap="14">
      <LicenceHead label={label} work={work} labels={labels} />
      {work.standard ? (
        <Text className="px-2 text-[13px] leading-[18px] text-muted">
          {standardNote(label, work.licence)}
        </Text>
      ) : null}
      <View className="gap-3 rounded-2xl bg-surface px-4 py-3.5">
        {paragraphsOf(text).map((paragraph, index) => (
          <Text key={index} selectable className="text-[15px] leading-5 text-foreground">
            {paragraph}
          </Text>
        ))}
      </View>
    </SettingsSheet>
  );
}
