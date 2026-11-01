import type { HapticsModule, ImpactStyles, NotificationTypes } from "./haptics-module.ts";

export type HapticsConfig<Impact extends ImpactStyles, Notification extends NotificationTypes> = {
  /** The app's module: `import * as Haptics from "expo-haptics"`. */
  haptics: HapticsModule<Impact, Notification>;
  /** Reads the app's haptics switch, at each call. */
  isEnabled: () => boolean;
};

/** Each call plays its haptic while the switch is on, and returns at once. */
export type Haptics = {
  /** An impact, `ImpactFeedbackStyle.Light`. */
  light: () => void;
  /** An impact, `ImpactFeedbackStyle.Medium`. */
  medium: () => void;
  /** An impact, `ImpactFeedbackStyle.Heavy`. */
  heavy: () => void;
  /** A notification, `NotificationFeedbackType.Success`. */
  success: () => void;
  /** A notification, `NotificationFeedbackType.Warning`. */
  warning: () => void;
  /** A notification, `NotificationFeedbackType.Error`. */
  error: () => void;
  /** The tick of a selection that changed. */
  selection: () => void;
};

/** Plays expo-haptics' feedback behind the app's own switch, read at each call. */
export function createHaptics<Impact extends ImpactStyles, Notification extends NotificationTypes>(
  config: HapticsConfig<Impact, Notification>,
): Haptics {
  const { haptics } = config;
  const { ImpactFeedbackStyle: impact, NotificationFeedbackType: notification } = haptics;

  const whileEnabled = (feedback: () => Promise<void>) => () => {
    if (!config.isEnabled()) {
      return;
    }
    // expo-haptics rejects on a build without its native module; a haptic has nothing to report.
    void feedback().catch(() => undefined);
  };

  return {
    light: whileEnabled(() => haptics.impactAsync(impact.Light)),
    medium: whileEnabled(() => haptics.impactAsync(impact.Medium)),
    heavy: whileEnabled(() => haptics.impactAsync(impact.Heavy)),
    success: whileEnabled(() => haptics.notificationAsync(notification.Success)),
    warning: whileEnabled(() => haptics.notificationAsync(notification.Warning)),
    error: whileEnabled(() => haptics.notificationAsync(notification.Error)),
    selection: whileEnabled(() => haptics.selectionAsync()),
  };
}
