import { cn } from "heroui-native";
import type { ReactNode } from "react";
import { Text, View } from "react-native";
import Animated from "react-native-reanimated";
import * as z from "zod/mini";

import { useLargeTitle } from "#src/settings/sheet-band.tsx";

import { useAcknowledgements } from "./create-acknowledgements.ts";
import type { AcknowledgementsSource } from "./create-acknowledgements.ts";
import { creditOf, versionsOf } from "./labels.ts";
import type { AcknowledgementsLabels } from "./labels.ts";
import type { Acknowledgement } from "./schema.ts";
import type { AcknowledgementsScrollProps } from "./scroll-props.ts";
import { labelOf, paragraphsOf } from "./works.ts";

/** The licence content's parts that take classes, merged over ui's own with HeroUI's `cn`. */
export type LicenceContentClassNames = {
  /** The lines over the licence text: the work's credit and its versions. */
  credit?: string | undefined;
  /** The card the licence text sits in. */
  licenceCard?: string | undefined;
  /** Each paragraph of the licence text. */
  licenceText?: string | undefined;
};

export type LicenceContentProps = AcknowledgementsScrollProps & {
  classNames?: LicenceContentClassNames;
  /** The app's list, from `createAcknowledgements`. */
  acknowledgements: AcknowledgementsSource;
  /** The route's `entry` param, as `onOpenLicence` handed it over; parsed here. */
  entry: string | string[] | undefined;
  /** Over the credit, scrolling with it, given the work's name, such as the app's large title. */
  renderHeader?: (name: string) => ReactNode;
  labels: AcknowledgementsLabels;
  /**
   * Over the text of a work that ships no copy of its licence, such as "suncalc names the MIT licence
   * but ships no copy of it, so this is the licence's standard text."
   */
  standardNote: (name: string, licence: string) => string;
  /**
   * In place of the content once the list holds no work at `entry`, such as expo-router's
   * `Redirect` to the list; an empty scroll view without it.
   */
  notFound?: ReactNode;
};

const entrySchema = z.string().check(z.regex(/^(0|[1-9]\d*)$/));

/** The work at `entry`: `unread` while the list loads and after it failed. */
export type LicenceState =
  | { status: "unread" }
  | { status: "missing" }
  | { status: "found"; label: string; work: Acknowledgement; text: string };

export function useLicence(
  acknowledgements: AcknowledgementsSource,
  entry: string | string[] | undefined,
): LicenceState {
  const list = useAcknowledgements(acknowledgements);
  if (list === undefined) {
    return { status: "unread" };
  }

  const parsed = entrySchema.safeParse(entry);
  const work = parsed.success ? list.works[Number(parsed.data)] : undefined;
  if (work === undefined) {
    return { status: "missing" };
  }

  return {
    status: "found",
    label: labelOf(acknowledgements.featured, work.name),
    work,
    // The schema holds every `text` inside `texts`.
    text: list.texts[work.text] ?? "",
  };
}

/** The app's header, the credit and the versions of the work, in the wrapper a band measures. */
function LicenceHead({
  header,
  work,
  labels,
  classNames,
}: {
  header: ReactNode;
  work: Acknowledgement;
  labels: AcknowledgementsLabels;
  classNames: LicenceContentClassNames | undefined;
}): ReactNode {
  const { onParentLayout } = useLargeTitle();
  const versions = versionsOf(work, labels);
  const creditClassName = cn("px-2 text-[15px] leading-5 text-muted", classNames?.credit) || "";

  return (
    <View className="gap-1" {...(onParentLayout === undefined ? {} : { onLayout: onParentLayout })}>
      {header}
      <Text className={creditClassName}>{creditOf(work, labels)}</Text>
      {versions === undefined ? null : <Text className={creditClassName}>{versions}</Text>}
    </View>
  );
}

/**
 * One work's credit and full licence text, which is its own scroll view, for a frame of the app's
 * own. Each paragraph is its own selectable text, so a long press offers iOS's Copy for it.
 */
export function LicenceContent({
  acknowledgements,
  entry,
  renderHeader,
  labels,
  standardNote,
  notFound,
  classNames,
  contentContainerClassName,
  ...scroll
}: LicenceContentProps): ReactNode {
  const licence = useLicence(acknowledgements, entry);

  if (licence.status === "missing" && notFound !== undefined) {
    return notFound;
  }

  return (
    <Animated.ScrollView
      {...scroll}
      contentContainerClassName={cn("gap-3.5", contentContainerClassName) || ""}>
      {licence.status === "found" ? (
        <>
          <LicenceHead
            header={renderHeader?.(licence.label)}
            work={licence.work}
            labels={labels}
            classNames={classNames}
          />
          {licence.work.standard ? (
            <Text className="px-2 text-[13px] leading-[18px] text-muted">
              {standardNote(licence.label, licence.work.licence)}
            </Text>
          ) : null}
          <View
            className={
              cn("gap-3 rounded-2xl bg-surface px-4 py-3.5", classNames?.licenceCard) || ""
            }>
            {paragraphsOf(licence.text).map((paragraph, index) => (
              <Text
                key={index}
                selectable
                className={
                  cn("text-[15px] leading-5 text-foreground", classNames?.licenceText) || ""
                }>
                {paragraph}
              </Text>
            ))}
          </View>
        </>
      ) : null}
    </Animated.ScrollView>
  );
}
