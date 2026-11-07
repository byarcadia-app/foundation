import { act, render } from "@testing-library/react";
import type { ReactElement } from "react";
import { vi } from "vite-plus/test";

import {
  createFakeGlassEffect,
  createFakeHaptics,
  createFakeRouter,
  createFakeSymbols,
} from "./app-modules.tsx";
import type { GlassGates } from "./app-modules.tsx";

type Launch = GlassGates & {
  isReduceTransparencyEnabled?: boolean;
  /** The theme Uniwind paints. */
  theme?: "light" | "dark";
};

/**
 * Launches the app anew, with its modules handed to `UiProvider`. `accessibility` keeps the last
 * setting it read for the whole session, so each test loads the Package and its stand-ins fresh.
 */
export async function launchApp({
  isReduceTransparencyEnabled = false,
  theme = "light",
  ...gates
}: Launch = {}) {
  vi.resetModules();
  const reactNative = await import("#test/react-native.tsx");
  const uniwind = await import("#test/uniwind.ts");
  const heroui = await import("#test/heroui-native.tsx");
  reactNative.setSystemSetting("reduceTransparencyChanged", isReduceTransparencyEnabled);
  uniwind.paintTheme(theme);

  const ui = await import("#src/index.ts");
  const glassEffect = createFakeGlassEffect(gates);
  const symbols = createFakeSymbols();
  const haptics = createFakeHaptics();
  const router = createFakeRouter();

  /** Renders `element` inside `UiProvider`, once iOS has answered the settings' first reads. */
  const renderInApp = async (element: ReactElement) => {
    const result = render(
      <ui.UiProvider
        haptics={haptics}
        glassEffect={glassEffect}
        symbols={symbols}
        router={router}
        labels={{ goBack: "Go back" }}>
        {element}
      </ui.UiProvider>,
    );
    await act(async () => {});
    return result;
  };

  return {
    ui,
    glassEffect,
    symbols,
    haptics,
    router,
    renderInApp,
    renderedButtons: heroui.renderedButtons,
    themeValue: heroui.themeValue,
    setSystemSetting: reactNative.setSystemSetting,
    paintTheme: uniwind.paintTheme,
  };
}
