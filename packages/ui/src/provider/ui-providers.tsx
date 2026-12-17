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

export type UiProvidersProps = UiProviderProps & {
  /** Where HeroUI's toasts sit; HeroUI's `top` when absent. */
  toastPlacement?: "top" | "bottom";
};

/**
 * The providers of the app's root, outermost first: the gesture root, which a toast's swipe needs,
 * `ReduceMotionBridge`, keyboard-controller's, HeroUI's and `UiProvider`. Reduce Motion turns
 * HeroUI's animations off, the press scale with them. The app adds no safe-area provider.
 */
export function UiProviders({ toastPlacement, ...ui }: UiProvidersProps): ReactElement {
  const isReduceMotion = useReduceMotion();
  const config: HeroUINativeConfig = {
    ...(toastPlacement === undefined
      ? {}
      : { toast: { defaultProps: { placement: toastPlacement } } }),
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
