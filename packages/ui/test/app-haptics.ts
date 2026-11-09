import { createHaptics } from "#src/index.ts";
import type { Haptics, HapticsConfig } from "#src/index.ts";

import { createFakeExpoHaptics } from "./fake-expo-haptics.ts";

type Setup = {
  /** What the app's switch reads at first; on by default, as the app's storage has it. */
  isEnabled?: boolean;
  /** The app's read of its switch, in place of the one the test flips. */
  readSwitch?: () => boolean;
  onError?: HapticsConfig["onError"];
};

/** An app's `createHaptics` over a fake expo-haptics and a switch the test flips. */
export function appHaptics(setup: Setup = {}) {
  const device = createFakeExpoHaptics();
  let isEnabled = setup.isEnabled ?? true;

  const haptics: Haptics = createHaptics({
    haptics: device,
    isEnabled: setup.readSwitch ?? (() => isEnabled),
    ...(setup.onError === undefined ? {} : { onError: setup.onError }),
  });

  return {
    ...haptics,
    device,
    setEnabled: (next: boolean) => {
      isEnabled = next;
    },
  };
}

/** Lets every call the Package made answer, so `played` holds what it played. */
export async function settle() {
  await new Promise((resolve) => setTimeout(resolve, 0));
}
