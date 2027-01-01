import { UiProviders as Providers } from "@byarcadia-app/ui";
import * as Blur from "expo-blur";
import * as GlassEffect from "expo-glass-effect";
import { router, useIsFocused } from "expo-router";
import { HeaderShownContext } from "expo-router/react-navigation";
import * as Symbols from "expo-symbols";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { captureException } from "@/infra/error-reporting";
import { haptics } from "@/infra/haptics";

const focus = { useIsFocused };

/** ui's root providers with the app's modules, labels and reporter. */
export function UiProviders({ children }: { children: ReactNode }) {
  const { t } = useTranslation();

  return (
    <Providers
      haptics={haptics}
      glassEffect={GlassEffect}
      symbols={Symbols}
      blur={Blur}
      headerEdge="soft"
      router={router}
      headerShownContext={HeaderShownContext}
      focus={focus}
      toastPlacement="bottom"
      onError={captureException}
      labels={{
        done: t("common.done"),
        cancel: t("common.cancel"),
        confirm: t("common.confirm"),
      }}>
      {children}
    </Providers>
  );
}
