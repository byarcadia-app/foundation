import type { ReactNode } from "react";
import { Text, View } from "react-native";

import { appVersion } from "#src/help/help-links.ts";
import type { ApplicationModule, AppVersion } from "#src/help/help-links.ts";

const LINE_CLASS = "text-center text-[13px] leading-[18px] text-muted";

export type AppFooterProps = {
  /** The app's module, `import * as Application from "expo-application"`. */
  application: ApplicationModule;
  /** The first line, given the version and the build, such as "Cardpost 1.4 (37)". */
  versionLabel: (version: AppVersion) => string;
  /** The second line, the maker, such as "Made by byArcadia". */
  maker: string;
};

/** The lines Settings and About end with: the name with its version and build, and the maker. */
export function AppFooter({ application, versionLabel, maker }: AppFooterProps): ReactNode {
  return (
    <View className="items-center gap-0.5 py-1">
      <Text className={LINE_CLASS}>{versionLabel(appVersion(application))}</Text>
      <Text className={LINE_CLASS}>{maker}</Text>
    </View>
  );
}
