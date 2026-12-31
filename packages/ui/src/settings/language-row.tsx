import type { ReactNode } from "react";
import { Linking } from "react-native";

import { reportThrow } from "#src/provider/rethrow-later.ts";
import type { UiErrorHandler } from "#src/provider/ui-modules.ts";
import { useUi } from "#src/provider/ui-provider.tsx";

import { SettingsRow } from "./settings-section.tsx";
import type { SettingsRowClassNames } from "./settings-section.tsx";

/** The app's words for `LanguageRow`: the Package ships no language. */
export type LanguageRowLabels = {
  /** VoiceOver's hint on a row that leaves the app, such as "Opens outside the app". */
  opensOutside: string;
};

export type LanguageRowProps = {
  /** The row's words, such as "App language". */
  title: string;
  /** The language the app shows, such as "Polski". */
  value: string;
  /** Whether the value wraps under the title, as it does at an accessibility text size. */
  isStacked: boolean;
  labels: LanguageRowLabels;
  /** `SettingsRow`'s, such as the size the app's other settings rows have. */
  classNames?: SettingsRowClassNames;
  /** On the pressable of the row: the automation id, such as `settings.language`. */
  testID?: string;
};

/** Opens the app's page in Settings; a rejection goes to `onError`, and is dropped without one. */
function openAppSettings(onError: UiErrorHandler | undefined): void {
  const report = (cause: unknown) => {
    if (onError !== undefined) {
      reportThrow(onError, cause, "ui.languageRow.open");
    }
  };
  Linking.openSettings().catch(report);
}

/**
 * The "App language" row, which opens the app's page in iPhone Settings. A page iOS cannot open goes
 * to `UiProvider`'s `onError` and is dropped without one, since a rethrow would end the app (ADR 0007).
 */
export function LanguageRow({
  title,
  value,
  isStacked,
  labels,
  classNames,
  testID,
}: LanguageRowProps): ReactNode {
  const { onError } = useUi("LanguageRow");

  return (
    <SettingsRow
      title={title}
      value={value}
      isStacked={isStacked}
      suffix="out"
      {...(classNames !== undefined && { classNames })}
      {...(testID !== undefined && { testID })}
      accessibilityRole="link"
      accessibilityHint={labels.opensOutside}
      onPress={() => {
        openAppSettings(onError);
      }}
    />
  );
}
