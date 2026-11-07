import type {
  EdgeInsets,
  useSafeAreaInsets as realUseSafeAreaInsets,
} from "react-native-safe-area-context";

const NO_INSETS: EdgeInsets = { top: 0, right: 0, bottom: 0, left: 0 };

let insets: EdgeInsets = NO_INSETS;

/** The device's insets from now on: 34 pt at the bottom on an iPhone with a home indicator. */
export function setDeviceInsets(next: Partial<EdgeInsets>): void {
  insets = { ...NO_INSETS, ...next };
}

export const useSafeAreaInsets: typeof realUseSafeAreaInsets = () => insets;
