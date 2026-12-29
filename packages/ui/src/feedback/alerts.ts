import { useMemo } from "react";
import { Alert } from "react-native";

import type { AlertLabels } from "#src/provider/ui-modules.ts";
import { useUi } from "#src/provider/ui-provider.tsx";

export type NoticeContent = {
  title: string;
  message?: string;
  /** Replaces the label of the one button. */
  dismissText?: string;
  onDismiss?: () => void;
};

export type ConfirmContent = NoticeContent & {
  /** Replaces the label of the button that acts. */
  confirmText?: string;
  /** Synchronous: a rejected promise here reports nothing. Do the async work in the caller. */
  onConfirm?: () => void;
};

/** Native rather than HeroUI's `Dialog`: it is the system's own alert, which VoiceOver already reads. */
export function showNotice(
  { title, message, dismissText, onDismiss }: NoticeContent,
  labels: AlertLabels,
): void {
  Alert.alert(title, message, [{ text: dismissText ?? labels.done, onPress: onDismiss }]);
}

/** `confirmText` is always the button that acts, drawn as destructive. */
export function showDestructiveConfirm(
  { title, message, dismissText, onDismiss, confirmText, onConfirm }: ConfirmContent,
  labels: AlertLabels,
): void {
  Alert.alert(title, message, [
    { text: dismissText ?? labels.cancel, onPress: onDismiss, style: "cancel" },
    { text: confirmText ?? labels.confirm, onPress: onConfirm, style: "destructive" },
  ]);
}

/** As `showDestructiveConfirm`, with a plain button that acts, such as Try Again. */
export function showConfirm(
  { title, message, dismissText, onDismiss, confirmText, onConfirm }: ConfirmContent,
  labels: AlertLabels,
): void {
  Alert.alert(title, message, [
    { text: dismissText ?? labels.cancel, onPress: onDismiss, style: "cancel" },
    { text: confirmText ?? labels.confirm, onPress: onConfirm },
  ]);
}

export type Alerts = {
  showNotice: (content: NoticeContent) => void;
  showDestructiveConfirm: (content: ConfirmContent) => void;
  showConfirm: (content: ConfirmContent) => void;
};

/** The three alerts with the labels `UiProvider` holds; it throws outside the provider. */
export function useAlerts(): Alerts {
  const { labels } = useUi("useAlerts");

  return useMemo(
    () => ({
      showNotice: (content) => {
        showNotice(content, labels);
      },
      showDestructiveConfirm: (content) => {
        showDestructiveConfirm(content, labels);
      },
      showConfirm: (content) => {
        showConfirm(content, labels);
      },
    }),
    [labels],
  );
}
