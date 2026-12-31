import { act, render, type RenderResult } from "@testing-library/react";
import { createContext, StrictMode } from "react";
import type { ReactElement } from "react";
import type { EdgeInsets } from "react-native-safe-area-context";
import { vi } from "vite-plus/test";

import type { HeaderEdge, PressFeedback } from "#src/index.ts";

import {
  alertLabels,
  createFakeBlur,
  createFakeErrors,
  createFakeGlassEffect,
  createFakeHaptics,
  createFakeRouter,
  createFakeSymbols,
} from "./app-modules.tsx";
import type { GlassGates } from "./app-modules.tsx";

type Launch = GlassGates & {
  isReduceMotionEnabled?: boolean;
  isReduceTransparencyEnabled?: boolean;
  /** The theme Uniwind paints. */
  theme?: "light" | "dark";
  /** The device's safe-area insets; none by default. */
  insets?: Partial<EdgeInsets>;
  /** Whether the app hands its expo-blur to `UiProvider`; it does by default. */
  hasBlur?: boolean;
  /** The app's press, handed to `UiProvider`; none by default. */
  pressFeedback?: PressFeedback;
  /** Whether the app leaves the buttons' press haptics on; it sets nothing by default. */
  hasPressHaptics?: boolean;
  /** How the app's headers end, handed to `UiProvider`; it sets nothing by default. */
  headerEdge?: HeaderEdge;
  /** The app's `onError`, handed to `UiProvider`: the fake by default, or none. */
  onError?: "fake" | "none" | ((cause: unknown, context: { operation: string }) => void);
};

/**
 * Launches the app anew, with its modules handed to `UiProvider`. `accessibility` keeps the last
 * setting it read for the whole session, so each test loads the Package and its stand-ins fresh.
 */
export async function launchApp({
  isReduceMotionEnabled = false,
  isReduceTransparencyEnabled = false,
  theme = "light",
  insets = {},
  hasBlur = true,
  pressFeedback,
  hasPressHaptics,
  headerEdge,
  onError = "fake",
  ...gates
}: Launch = {}) {
  vi.resetModules();
  const reactNative = await import("./react-native.tsx");
  const uniwind = await import("./uniwind.ts");
  const heroui = await import("./heroui-native.tsx");
  const keyboard = await import("./keyboard-controller.tsx");
  const scrollers = await import("./scrollers.ts");
  const safeArea = await import("./safe-area-context.ts");
  const reanimated = await import("./reanimated.ts");
  const gestures = await import("./gesture-handler.tsx");
  reactNative.setSystemSetting("reduceMotionChanged", isReduceMotionEnabled);
  reanimated.launchWithReduceMotion(isReduceMotionEnabled);
  reactNative.setSystemSetting("reduceTransparencyChanged", isReduceTransparencyEnabled);
  uniwind.paintTheme(theme);
  safeArea.setDeviceInsets(insets);

  const ui = await import("#src/index.ts");
  const glassEffect = createFakeGlassEffect(gates);
  const symbols = createFakeSymbols();
  const blur = createFakeBlur();
  const haptics = createFakeHaptics();
  const router = createFakeRouter();
  const errors = createFakeErrors();
  /** expo-router's `HeaderShownContext`, which each native stack sets for its screens. */
  const headerShownContext = createContext(false);

  /** Renders `element` inside `UiProvider` and, when `strict`, `StrictMode`, once iOS has answered the settings' first reads. */
  const inProvider = (element: ReactElement) => (
    <>
      <ui.UiProvider
        haptics={haptics}
        glassEffect={glassEffect}
        symbols={symbols}
        {...(hasBlur ? { blur } : {})}
        {...(pressFeedback === undefined ? {} : { pressFeedback })}
        {...(hasPressHaptics === undefined ? {} : { hasPressHaptics })}
        {...(headerEdge === undefined ? {} : { headerEdge })}
        router={router}
        headerShownContext={headerShownContext}
        labels={alertLabels}
        {...(onError === "none" ? {} : { onError: onError === "fake" ? errors.onError : onError })}>
        {element}
      </ui.UiProvider>
      <router.Host />
    </>
  );
  const renderInApp = async (
    element: ReactElement,
    { strict = false } = {},
  ): Promise<RenderResult> => {
    const app = inProvider(element);
    const result = render(strict ? <StrictMode>{app}</StrictMode> : app);
    await act(async () => {});
    return result;
  };

  return {
    ui,
    glassEffect,
    symbols,
    blur,
    haptics,
    router,
    headerShownContext,
    errors,
    shownAlerts: reactNative.shownAlerts,
    openedUrls: reactNative.openedUrls,
    setCanOpenUrls: reactNative.setCanOpenUrls,
    openedSettings: () => reactNative.openedSettings,
    setSettingsFailure: reactNative.setSettingsFailure,
    shared: reactNative.shared,
    setShareFailure: reactNative.setShareFailure,
    /** The person picks a text size; a component reads it on its next render. */
    setFontScale: reactNative.setFontScale,
    renderedProviderConfigs: heroui.renderedProviderConfigs,
    /** The toasts that are up from now on; none to hide them all. */
    setToasts: inAct(heroui.setToasts),
    /** The app's theme sets its CSS variables; a hook reads them on its next render. */
    setCSSVariables: uniwind.setCSSVariables,
    renderInApp,
    /** `element` as `renderInApp` wraps it, for a `rerender`. */
    inProvider,
    renderedButtons: heroui.renderedButtons,
    renderedPressableFeedbacks: heroui.renderedPressableFeedbacks,
    renderedScrollViews: keyboard.renderedScrollViews,
    themeValue: heroui.themeValue,
    setSystemSetting: reactNative.setSystemSetting,
    paintTheme: uniwind.paintTheme,
    /** The safe-area provider publishes new insets; a component reads them on its next render. */
    setDeviceInsets: safeArea.setDeviceInsets,
    /** The stand-in's `View`, whose ref answers `measureInWindow` from `placeInWindow`. */
    View: reactNative.View,
    dropDomReads: reactNative.dropDomReads,
    windowSize: reactNative.WINDOW,
    makeMutable: reanimated.makeMutable,
    /** Every `withTiming` and `withSpring` started since launch, in order. */
    startedAnimations: reanimated.startedAnimations,
    /** Holds every animation started from now on at the value it starts from. */
    holdAnimations: reanimated.holdAnimations,
    stopFrameRenders: reanimated.stopFrameRenders,
    /** How many shared values an endless loop moves now. */
    runningLoopCount: reanimated.runningLoopCount,
    /** A finger pans across the last pan gesture rendered; whether it activated. */
    pan: (gesture: Parameters<typeof gestures.pan>[0]): boolean => {
      let hasActivated = false;
      act(() => {
        hasActivated = gestures.pan(gesture);
      });
      return hasActivated;
    },
    placeInWindow: reactNative.placeInWindow,
    styleOf: reactNative.styleOf,
    scrolledTo: keyboard.scrolledTo,
    fireLayout: inAct(reactNative.fireLayout),
    scrollContent: inAct(scrollers.scrollContent),
    resizeContent: inAct(scrollers.resizeContent),
    focusInput: inAct(keyboard.focusInput),
    showKeyboard: inAct(keyboard.showKeyboard),
    settleKeyboard: inAct(keyboard.settleKeyboard),
    hideKeyboard: inAct(keyboard.hideKeyboard),
    /** Waits for the frames `measureInWindow` was asked for, as a device answers on a later task. */
    settleMeasures: () => act(reactNative.settleMeasures),
  };
}

/** A platform event in `act`, as Testing Library's `fireEvent` runs a DOM event. */
function inAct<A extends unknown[]>(fire: (...args: A) => void): (...args: A) => void {
  return (...args) => {
    act(() => fire(...args));
  };
}
