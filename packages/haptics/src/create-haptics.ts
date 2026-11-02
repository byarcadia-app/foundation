import type { HapticsModule, ImpactStyles, NotificationTypes } from "./haptics-module.ts";

export type HapticsConfig<Impact extends ImpactStyles, Notification extends NotificationTypes> = {
  /** The app's module: `import * as Haptics from "expo-haptics"`. */
  haptics: HapticsModule<Impact, Notification>;
  /** Reads the app's haptics switch, at each call. */
  isEnabled: () => boolean;
  /** Called with each haptic the SDK rejects; without it, a rejection is dropped. */
  onError?: (error: HapticsError) => void;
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

/** A haptic expo-haptics rejected, as on a build without its native module. */
export type HapticsError = {
  /** The call whose haptic failed. */
  readonly feedback: keyof Haptics;
  /** What expo-haptics rejected with. */
  readonly cause: unknown;
};

/** Plays expo-haptics' feedback behind the app's own switch, read at each call. */
export function createHaptics<Impact extends ImpactStyles, Notification extends NotificationTypes>(
  config: HapticsConfig<Impact, Notification>,
): Haptics {
  const { haptics } = config;
  const { ImpactFeedbackStyle: impact, NotificationFeedbackType: notification } = haptics;

  const play = async (feedback: keyof Haptics, call: () => Promise<void>) => {
    try {
      await call();
    } catch (cause) {
      config.onError?.({ feedback, cause });
    }
  };

  const whileEnabled = (feedback: keyof Haptics, call: () => Promise<void>) => () => {
    if (!config.isEnabled()) {
      return;
    }
    void play(feedback, call);
  };

  return {
    light: whileEnabled("light", () => haptics.impactAsync(impact.Light)),
    medium: whileEnabled("medium", () => haptics.impactAsync(impact.Medium)),
    heavy: whileEnabled("heavy", () => haptics.impactAsync(impact.Heavy)),
    success: whileEnabled("success", () => haptics.notificationAsync(notification.Success)),
    warning: whileEnabled("warning", () => haptics.notificationAsync(notification.Warning)),
    error: whileEnabled("error", () => haptics.notificationAsync(notification.Error)),
    selection: whileEnabled("selection", () => haptics.selectionAsync()),
  };
}
