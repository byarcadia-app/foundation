import { createErrorBoundary } from "@byarcadia-app/error-reporting";
import { CrashScreen } from "@byarcadia-app/ui";
import * as SplashScreen from "expo-splash-screen";

import { i18n } from "@/localization";

import { captureException, reportRejection } from "./reporter";

export const ErrorBoundary = createErrorBoundary({
  reporter: { captureException, reportRejection },
  // No provider stands above this screen: its copy comes from the i18next instance.
  renderError: ({ retry }) => (
    <CrashScreen
      title={i18n.t("crash.title")}
      message={i18n.t("crash.message")}
      retry={{ label: i18n.t("crash.retry"), onPress: retry }}
    />
  ),
  onReported: () => {
    void SplashScreen.hideAsync();
  },
});
