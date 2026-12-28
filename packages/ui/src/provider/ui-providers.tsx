import { HeroUINativeProvider } from "heroui-native";
import type { HeroUINativeConfig } from "heroui-native";
import type { ReactElement } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";

import { ReduceMotionBridge } from "#src/accessibility/reduce-motion-bridge.tsx";
import { useReduceMotion } from "#src/accessibility/use-reduce-motion.ts";

import { UiProvider } from "./ui-provider.tsx";
import type { UiProviderProps } from "./ui-provider.tsx";

// The gesture root is no React Native view Uniwind styles, so it takes no `className`.
const ROOT_STYLE = { flex: 1 };

// HeroUI exports its whole config and not the toast's part of it.
type ToastConfig = Extract<HeroUINativeConfig["toast"], object>;

export type UiProvidersProps = UiProviderProps & {
  /** Where HeroUI's toasts sit; HeroUI's `top` when absent. */
  toastPlacement?: "top" | "bottom";
  /**
   * HeroUI's toast insets: how far a toast stays from each edge of the screen, in points. An edge
   * given here replaces HeroUI's distance, the safe area inset included, and an edge left out keeps
   * it. `{ bottom: 90 }` stands a bottom toast above a native tab bar.
   */
  toastInsets?: ToastConfig["insets"];
};

/**
 * The providers of the app's root, outermost first: the gesture root, `ReduceMotionBridge`,
 * keyboard-controller's, HeroUI's and `UiProvider`. Reduce Motion turns HeroUI's animations off, and
 * the Package's buttons dim on a press instead. The app adds no safe-area provider.
 */
export function UiProviders({
  toastPlacement,
  toastInsets,
  ...ui
}: UiProvidersProps): ReactElement {
  const isReduceMotion = useReduceMotion();
  const toast: ToastConfig = {
    ...(toastPlacement === undefined ? {} : { defaultProps: { placement: toastPlacement } }),
    ...(toastInsets === undefined ? {} : { insets: toastInsets }),
  };
  const config: HeroUINativeConfig = {
    ...(Object.keys(toast).length === 0 ? {} : { toast }),
    ...(isReduceMotion ? { animation: "disable-all" } : {}),
  };

  return (
    <GestureHandlerRootView style={ROOT_STYLE}>
      <ReduceMotionBridge />
      <KeyboardProvider>
        <HeroUINativeProvider config={config}>
          <UiProvider {...ui} />
        </HeroUINativeProvider>
      </KeyboardProvider>
    </GestureHandlerRootView>
  );
}
