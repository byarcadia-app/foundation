import type { ReactNode } from "react";
import { Share } from "react-native";

import { useAlerts } from "#src/feedback/alerts.ts";
import {
  appVersion,
  openMail,
  openOutside,
  reviewUrl,
  storeUrl,
  supportMailUrl,
} from "#src/help/help-links.ts";
import type { ApplicationModule } from "#src/help/help-links.ts";
import { reportThrow } from "#src/provider/rethrow-later.ts";
import { useUi } from "#src/provider/ui-provider.tsx";

import { SettingsRow, SettingsSection } from "./settings-section.tsx";
import type { SettingsRowClassNames, SettingsSectionClassNames } from "./settings-section.tsx";

/** The app's words for `HelpSection`: the Package ships no language. */
export type HelpSectionLabels = {
  rate: string;
  share: string;
  /** The text a share carries beside the App Store link. */
  shareMessage: string;
  contact: string;
  /** VoiceOver's hint on a row that leaves the app, such as "Opens outside the app". */
  opensOutside: string;
  mailSubject: string;
  /** The mail's body, given the version and the build as `1.4 (37)`. */
  mailBody: (version: string) => string;
  /** The notice's title when no mail account answers; its message is the address. */
  noMail: string;
  /** The notice's button, such as "OK"; `UiProvider`'s `done` label when absent. */
  noMailDismiss?: string;
};

/** The card's parts that take classes, merged as a `SettingsSection`'s and a `SettingsRow`'s are. */
export type HelpSectionClassNames = Pick<SettingsRowClassNames, "row" | "title"> &
  SettingsSectionClassNames;

export type HelpSectionProps = {
  /** The address Contact support writes to. */
  supportAddress: string;
  /** The app's App Store id: Rate and Share are not shown without it. */
  appStoreId?: string | undefined;
  /** The app's module, `import * as Application from "expo-application"`, for the mail's version. */
  application: ApplicationModule;
  labels: HelpSectionLabels;
  /** `row` and `title` reach all three rows; `card` and `separator`, the card. */
  classNames?: HelpSectionClassNames;
  /** The automation id of each row, on its pressable, such as `settings.contact`. */
  testIDs?: { rate?: string; share?: string; contact?: string };
};

/** Rate, Share and Contact support: the card of Settings that speaks to the app's maker. */
export function HelpSection({
  supportAddress,
  appStoreId,
  application,
  labels,
  classNames,
  testIDs = {},
}: HelpSectionProps): ReactNode {
  const { onError } = useUi("HelpSection");
  const { showNotice } = useAlerts();

  const contact = () => {
    const url = supportMailUrl({
      address: supportAddress,
      subject: labels.mailSubject,
      body: labels.mailBody,
      version: appVersion(application),
    });
    void openMail(url, {
      onUnavailable: () => {
        showNotice({
          title: labels.noMail,
          message: supportAddress,
          ...(labels.noMailDismiss === undefined ? {} : { dismissText: labels.noMailDismiss }),
        });
      },
      ...(onError === undefined ? {} : { onError }),
    });
  };

  const rowClassNames = { row: classNames?.row, title: classNames?.title };

  return (
    <SettingsSection classNames={{ card: classNames?.card, separator: classNames?.separator }}>
      {appStoreId === undefined ? null : (
        <SettingsRow
          key="rate"
          title={labels.rate}
          {...(testIDs.rate === undefined ? {} : { testID: testIDs.rate })}
          classNames={rowClassNames}
          suffix="out"
          accessibilityRole="link"
          accessibilityHint={labels.opensOutside}
          onPress={() => {
            openOutside(reviewUrl(appStoreId), onError);
          }}
        />
      )}
      {appStoreId === undefined ? null : (
        <SettingsRow
          key="share"
          title={labels.share}
          {...(testIDs.share === undefined ? {} : { testID: testIDs.share })}
          classNames={rowClassNames}
          onPress={() => {
            // A share sheet that fails is the platform's answer: dropped without `onError` (ADR 0007).
            Share.share({ message: labels.shareMessage, url: storeUrl(appStoreId) }).catch(
              (cause: unknown) => {
                if (onError !== undefined) {
                  reportThrow(onError, cause, "ui.helpSection.share");
                }
              },
            );
          }}
        />
      )}
      <SettingsRow
        key="contact"
        title={labels.contact}
        {...(testIDs.contact === undefined ? {} : { testID: testIDs.contact })}
        classNames={rowClassNames}
        suffix="out"
        accessibilityRole="link"
        accessibilityHint={labels.opensOutside}
        onPress={contact}
      />
    </SettingsSection>
  );
}
