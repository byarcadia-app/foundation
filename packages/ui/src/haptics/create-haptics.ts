import { rethrowLater } from "#src/provider/rethrow-later.ts";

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
  onError?: (cause: unknown, context: { operation: HapticsOperation }) => void;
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

/** The call whose haptic expo-haptics rejected, as on a build without its native module. */
export type HapticsOperation = `ui.haptics.${keyof Haptics}`;

/** Plays expo-haptics' feedback behind the app's own switch, read at each call. */
export function createHaptics(config: HapticsConfig): Haptics {
  const { haptics } = config;
  const { ImpactFeedbackStyle: impact, NotificationFeedbackType: notification } = haptics;

  const play = async (operation: HapticsOperation, call: () => Promise<void>) => {
    try {
      await call();
    } catch (cause) {
      try {
        config.onError?.(cause, { operation });
      } catch (thrown) {
        rethrowLater(thrown);
      }
    }
  };

  const whileEnabled = (operation: HapticsOperation, call: () => Promise<void>) => () => {
    if (!config.isEnabled()) {
      return;
    }
    void play(operation, call);
  };

  return {
    light: whileEnabled("ui.haptics.light", () => haptics.impactAsync(impact.Light)),
    medium: whileEnabled("ui.haptics.medium", () => haptics.impactAsync(impact.Medium)),
    heavy: whileEnabled("ui.haptics.heavy", () => haptics.impactAsync(impact.Heavy)),
    success: whileEnabled("ui.haptics.success", () =>
      haptics.notificationAsync(notification.Success),
    ),
    warning: whileEnabled("ui.haptics.warning", () =>
      haptics.notificationAsync(notification.Warning),
    ),
    error: whileEnabled("ui.haptics.error", () => haptics.notificationAsync(notification.Error)),
    selection: whileEnabled("ui.haptics.selection", () => haptics.selectionAsync()),
  };
}
