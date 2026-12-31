import { HeroUINativeProvider } from "heroui-native";
import type { HeroUINativeConfig } from "heroui-native";
import { useMemo, useState } from "react";
import type { ReactElement } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";

import { ReduceMotionBridge } from "#src/accessibility/reduce-motion-bridge.tsx";
import { useReduceMotion } from "#src/accessibility/use-reduce-motion.ts";
import { liftToasts } from "#src/feedback/toast/toast-lift.tsx";
import { createToastPlaces } from "#src/feedback/toast/toast-places.ts";
import { NO_PLACING, ToastPlacingContext } from "#src/feedback/toast/toast-placing.ts";
import type { ScreenFocus, ToastPlacing } from "#src/feedback/toast/toast-placing.ts";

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
  /**
   * The app's router, as `const focus = { useIsFocused }` over expo-router's hook. With it the screen
   * in front says where a bottom toast stands, and `toastInsets.bottom` holds only where none does.
   */
  focus?: ScreenFocus;
};

/**
 * The providers of the app's root, outermost first: the gesture root, `ReduceMotionBridge`,
 * keyboard-controller's, HeroUI's and `UiProvider`. Reduce Motion turns HeroUI's animations off, and
 * the Package's buttons dim on a press instead. The app adds no safe-area provider.
 */
export function UiProviders({
  toastPlacement,
  toastInsets,
  focus,
  ...ui
}: UiProvidersProps): ReactElement {
  const isReduceMotion = useReduceMotion();
  const [places] = useState(createToastPlaces);
  const fallbackBottom = toastInsets?.bottom;
  const placing = useMemo<ToastPlacing>(
    () =>
      focus === undefined
        ? NO_PLACING
        : { useIsFocused: focus.useIsFocused, places, fallbackBottom },
    [places, focus, fallbackBottom],
  );
  // The wrapper keeps the bottom distance: a new config would render every text of HeroUI again.
  const insets = focus === undefined ? toastInsets : { ...toastInsets, bottom: 0 };
  const toast: ToastConfig = {
    ...(toastPlacement === undefined ? {} : { defaultProps: { placement: toastPlacement } }),
    ...(insets === undefined ? {} : { insets }),
    ...(focus === undefined ? {} : { contentWrapper: liftToasts }),
  };
  const config: HeroUINativeConfig = {
    ...(Object.keys(toast).length === 0 ? {} : { toast }),
    ...(isReduceMotion ? { animation: "disable-all" } : {}),
  };

  return (
    <GestureHandlerRootView style={ROOT_STYLE}>
      <ReduceMotionBridge />
      <KeyboardProvider>
        <ToastPlacingContext value={placing}>
          <HeroUINativeProvider config={config}>
            <UiProvider {...ui} />
          </HeroUINativeProvider>
        </ToastPlacingContext>
      </KeyboardProvider>
    </GestureHandlerRootView>
  );
}
