import "@/infra/error-reporting/init";
import "@/localization";
import "@/global.css";
import { useScreenOptions } from "@byarcadia-app/ui";
import { Stack } from "expo-router";

import { DatabaseGate } from "@/db";
import { applyStoredColorScheme } from "@/infra/color-scheme";
import { ErrorBoundary } from "@/infra/error-reporting";
import { QueryProvider } from "@/providers/query-provider";
import { UiProviders } from "@/providers/ui-providers";

export { ErrorBoundary };

applyStoredColorScheme();

export default function RootLayout() {
  const screenOptions = useScreenOptions();

  return (
    <UiProviders>
      <DatabaseGate>
        <QueryProvider>
          <Stack screenOptions={{ ...screenOptions, headerShown: false }} />
        </QueryProvider>
      </DatabaseGate>
    </UiProviders>
  );
}
