import "@/infra/error-reporting/init";
import "@/localization";
import "@/global.css";
import { useBarOptions, useScreenOptions } from "@byarcadia-app/ui";
import { Stack } from "expo-router";

import { DatabaseGate } from "@/db";
import { applyStoredColorScheme } from "@/infra/color-scheme";
import { ErrorBoundary } from "@/infra/error-reporting";
import { NavigationTheme, useStatusBarOptions } from "@/providers/navigation-theme";
import { QueryProvider } from "@/providers/query-provider";
import { UiProviders } from "@/providers/ui-providers";

export { ErrorBoundary };

applyStoredColorScheme();

export default function RootLayout() {
  const screenOptions = useScreenOptions();
  const barOptions = useBarOptions();
  const statusBarOptions = useStatusBarOptions();

  return (
    <UiProviders>
      <DatabaseGate>
        <QueryProvider>
          <NavigationTheme>
            <Stack
              screenOptions={{
                ...screenOptions,
                ...barOptions,
                ...statusBarOptions,
                headerShown: false,
              }}
            />
          </NavigationTheme>
        </QueryProvider>
      </DatabaseGate>
    </UiProviders>
  );
}
