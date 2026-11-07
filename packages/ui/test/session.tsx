import { act, render } from "@testing-library/react";
import type { ReactElement } from "react";
import type { EdgeInsets } from "react-native-safe-area-context";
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
  /** The device's safe-area insets; none by default. */
  insets?: Partial<EdgeInsets>;
};

/**
 * Launches the app anew, with its modules handed to `UiProvider`. `accessibility` keeps the last
 * setting it read for the whole session, so each test loads the Package and its stand-ins fresh.
 */
export async function launchApp({
  isReduceTransparencyEnabled = false,
  theme = "light",
  insets = {},
  ...gates
}: Launch = {}) {
  vi.resetModules();
  const reactNative = await import("#test/react-native.tsx");
  const uniwind = await import("#test/uniwind.ts");
  const heroui = await import("#test/heroui-native.tsx");
  const keyboard = await import("#test/keyboard-controller.tsx");
  const safeArea = await import("#test/safe-area-context.ts");
  const reanimated = await import("#test/reanimated.ts");
  reactNative.setSystemSetting("reduceTransparencyChanged", isReduceTransparencyEnabled);
  uniwind.paintTheme(theme);
  safeArea.setDeviceInsets(insets);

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
    renderedScrollViews: keyboard.renderedScrollViews,
    renderedStickyViews: keyboard.renderedStickyViews,
    themeValue: heroui.themeValue,
    setSystemSetting: reactNative.setSystemSetting,
    paintTheme: uniwind.paintTheme,
    /** The stand-in's `View`, whose ref answers `measureInWindow` from `placeInWindow`. */
    View: reactNative.View,
    makeMutable: reanimated.makeMutable,
    placeInWindow: reactNative.placeInWindow,
    styleOf: reactNative.styleOf,
    scrolledTo: keyboard.scrolledTo,
    // The platform's events, each in `act`, as Testing Library's `fireEvent` runs a DOM event.
    fireLayout: (...args: Parameters<typeof reactNative.fireLayout>) => {
      act(() => reactNative.fireLayout(...args));
    },
    scrollContent: (...args: Parameters<typeof keyboard.scrollContent>) => {
      act(() => keyboard.scrollContent(...args));
    },
    resizeContent: (...args: Parameters<typeof keyboard.resizeContent>) => {
      act(() => keyboard.resizeContent(...args));
    },
    focusInput: (...args: Parameters<typeof keyboard.focusInput>) => {
      act(() => keyboard.focusInput(...args));
    },
    showKeyboard: (height: number) => {
      act(() => keyboard.showKeyboard(height));
    },
    hideKeyboard: () => {
      act(() => keyboard.hideKeyboard());
    },
  };
}
