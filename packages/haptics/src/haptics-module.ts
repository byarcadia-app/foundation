/** The impact styles the Package plays, from expo-haptics' `ImpactFeedbackStyle`. */
export type ImpactStyles = {
  readonly Light: string;
  readonly Medium: string;
  readonly Heavy: string;
};

/** The notification types the Package plays, from expo-haptics' `NotificationFeedbackType`. */
export type NotificationTypes = {
  readonly Success: string;
  readonly Warning: string;
  readonly Error: string;
};

/**
 * The calls the Package makes on the app's expo-haptics module, which the app passes in whole.
 * The enums come from the module, so each call takes the values its own SDK declares.
 */
export type HapticsModule<Impact extends ImpactStyles, Notification extends NotificationTypes> = {
  ImpactFeedbackStyle: Impact;
  NotificationFeedbackType: Notification;
  impactAsync: (style: NoInfer<Impact>[keyof ImpactStyles]) => Promise<void>;
  notificationAsync: (type: NoInfer<Notification>[keyof NotificationTypes]) => Promise<void>;
  selectionAsync: () => Promise<void>;
};
