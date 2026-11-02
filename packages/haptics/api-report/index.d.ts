/** The impact styles the Package plays, from expo-haptics' `ImpactFeedbackStyle`. */
type ImpactStyles = {
  readonly Light: string;
  readonly Medium: string;
  readonly Heavy: string;
};
/** The notification types the Package plays, from expo-haptics' `NotificationFeedbackType`. */
type NotificationTypes = {
  readonly Success: string;
  readonly Warning: string;
  readonly Error: string;
};
/**
 * The calls the Package makes on the app's expo-haptics module, which the app passes in whole.
 * The enums come from the module, so each call takes the values its own SDK declares.
 */
type HapticsModule<Impact extends ImpactStyles, Notification extends NotificationTypes> = {
  ImpactFeedbackStyle: Impact;
  NotificationFeedbackType: Notification;
  impactAsync: (style: NoInfer<Impact>[keyof ImpactStyles]) => Promise<void>;
  notificationAsync: (type: NoInfer<Notification>[keyof NotificationTypes]) => Promise<void>;
  selectionAsync: () => Promise<void>;
};
type HapticsConfig<Impact extends ImpactStyles, Notification extends NotificationTypes> = {
  /** The app's module: `import * as Haptics from "expo-haptics"`. */
  haptics: HapticsModule<Impact, Notification>;
  /** Reads the app's haptics switch, at each call. */
  isEnabled: () => boolean;
  /** Called with each haptic the SDK rejects; without it, a rejection is dropped. */
  onError?: (error: HapticsError) => void;
};
/** Each call plays its haptic while the switch is on, and returns at once. */
type Haptics = {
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
type HapticsError = {
  /** The call whose haptic failed. */
  readonly feedback: keyof Haptics;
  /** What expo-haptics rejected with. */
  readonly cause: unknown;
};
/** Plays expo-haptics' feedback behind the app's own switch, read at each call. */
export declare function createHaptics<Impact extends ImpactStyles, Notification extends NotificationTypes>(config: HapticsConfig<Impact, Notification>): Haptics;
export type { Haptics, HapticsConfig, HapticsError, HapticsModule, ImpactStyles, NotificationTypes };