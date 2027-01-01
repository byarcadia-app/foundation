import { createContext, createElement } from "react";
import type { Context, ReactElement } from "react";
import type {
  Edge,
  EdgeInsets,
  SafeAreaViewProps,
  useSafeAreaInsets as realUseSafeAreaInsets,
} from "react-native-safe-area-context";

import { View } from "./react-native.tsx";
import { resetAfterEachTest } from "./stand-in-reset.ts";

const NO_INSETS: EdgeInsets = { top: 0, right: 0, bottom: 0, left: 0 };

let insets: EdgeInsets = NO_INSETS;

/** The device's insets from now on: 34 pt at the bottom on an iPhone with a home indicator. */
export function setDeviceInsets(next: Partial<EdgeInsets>): void {
  insets = { ...NO_INSETS, ...next };
}

resetAfterEachTest(() => {
  insets = NO_INSETS;
});

/** `null` with no provider above, as in the library; the stand-in of HeroUI's provider gives the insets. */
export const SafeAreaInsetsContext: Context<EdgeInsets | null> = createContext<EdgeInsets | null>(
  null,
);

export const deviceInsets = (): EdgeInsets => insets;

export const useSafeAreaInsets: typeof realUseSafeAreaInsets = () => insets;

/**
 * The native `SafeAreaView`, which pads the listed edges by the insets it reads itself, so it needs
 * no provider above it. The Package hands it `edges` as a list, never a record.
 */
export function SafeAreaView({
  edges = ["top", "right", "bottom", "left"],
  children,
}: Omit<SafeAreaViewProps, "edges"> & { edges?: readonly Edge[] }): ReactElement {
  const style = Object.fromEntries(
    edges.map((edge) => [`padding${edge.charAt(0).toUpperCase()}${edge.slice(1)}`, insets[edge]]),
  );
  return createElement(View, { testID: "safe-area-view", style }, children);
}
