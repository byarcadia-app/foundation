/**
 * The calls the Package makes on the app's expo-haptics module, which the app passes in whole.
 * Methods are checked both ways, so the SDK's calls fit though they take optional enums, not
 * strings.
 */
export type HapticsModule = {
  ImpactFeedbackStyle: { readonly Light: string; readonly Medium: string; readonly Heavy: string };
  NotificationFeedbackType: {
    readonly Success: string;
    readonly Warning: string;
    readonly Error: string;
  };
  impactAsync(style?: string): Promise<void>;
  notificationAsync(type?: string): Promise<void>;
  selectionAsync(): Promise<void>;
};

export type HapticsConfig = {
  /** The app's module: `import * as Haptics from "expo-haptics"`. */
  haptics: HapticsModule;
  /** Reads the app's haptics switch, at each call. */
  isEnabled: () => boolean;
  /** Called with each haptic the SDK rejects; without it, a rejection is dropped. */
  onError?: (error: HapticsError) => void;
};

/** Each call plays its haptic while the switch is on, and returns at once. */
export type Haptics = {
  light: () => void;
  medium: () => void;
  heavy: () => void;
  success: () => void;
  warning: () => void;
  error: () => void;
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
export function createHaptics(config: HapticsConfig): Haptics {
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
