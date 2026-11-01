/*
 * The declarations of expo-haptics 57.0.3, copied from its `build/Haptics.d.ts` and
 * `build/Haptics.types.d.ts` without their doc comments; installing the SDK would bring all of `expo`.
 */
declare enum NotificationFeedbackType {
  Success = "success",
  Warning = "warning",
  Error = "error",
}

declare enum ImpactFeedbackStyle {
  Light = "light",
  Medium = "medium",
  Heavy = "heavy",
  Soft = "soft",
  Rigid = "rigid",
}

declare enum AndroidHaptics {
  Confirm = "confirm",
  Reject = "reject",
  Gesture_Start = "gesture-start",
  Gesture_End = "gesture-end",
  Toggle_On = "toggle-on",
  Toggle_Off = "toggle-off",
  Clock_Tick = "clock-tick",
  Context_Click = "context-click",
  Drag_Start = "drag-start",
  Keyboard_Tap = "keyboard-tap",
  Keyboard_Press = "keyboard-press",
  Keyboard_Release = "keyboard-release",
  Long_Press = "long-press",
  Virtual_Key = "virtual-key",
  Virtual_Key_Release = "virtual-key-release",
  No_Haptics = "no-haptics",
  Segment_Tick = "segment-tick",
  Segment_Frequent_Tick = "segment-frequent-tick",
  Text_Handle_Move = "text-handle-move",
}

declare function notificationAsync(type?: NotificationFeedbackType): Promise<void>;
declare function impactAsync(style?: ImpactFeedbackStyle): Promise<void>;
declare function selectionAsync(): Promise<void>;
declare function performAndroidHapticsAsync(type: AndroidHaptics): Promise<void>;

/** `typeof Haptics` for `import * as Haptics from "expo-haptics"`. */
export type ExpoHaptics = {
  NotificationFeedbackType: typeof NotificationFeedbackType;
  ImpactFeedbackStyle: typeof ImpactFeedbackStyle;
  AndroidHaptics: typeof AndroidHaptics;
  notificationAsync: typeof notificationAsync;
  impactAsync: typeof impactAsync;
  selectionAsync: typeof selectionAsync;
  performAndroidHapticsAsync: typeof performAndroidHapticsAsync;
};
