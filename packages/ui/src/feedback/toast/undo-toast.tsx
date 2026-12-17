import { Toast } from "heroui-native";
import type { ToastComponentProps } from "heroui-native";
import type { ReactNode } from "react";

import { useIsAx } from "#src/dynamic-type/use-is-ax.ts";
import { reportThrow } from "#src/provider/rethrow-later.ts";
import { useUiErrorHandler } from "#src/provider/ui-provider.tsx";

/** How long a toast such as "Removed Kate · Undo" stays, in milliseconds: its `duration`. */
export const UNDO_MS = 6000;

export type UndoToastProps = ToastComponentProps & {
  /** What the person just did, such as "Removed Kate". */
  label: string;
  /** The action's words, such as "Undo". */
  actionLabel: string;
  /** Told once the action hides the toast; a throw goes to `UiProvider`'s `onError`. */
  onUndo: () => void;
};

/**
 * A HeroUI toast with one action, such as "Removed Kate · Undo": the action hides the toast, then
 * calls `onUndo`. At the accessibility text sizes the action drops under the label, as a side by
 * side one would squeeze the label to a letter a line.
 */
export function UndoToast({ label, actionLabel, onUndo, ...toast }: UndoToastProps): ReactNode {
  const isAx = useIsAx();
  const onError = useUiErrorHandler();

  return (
    <Toast {...toast} className={isAx ? "gap-2" : "flex-row items-center gap-3"}>
      <Toast.Title className={isAx ? "" : "flex-1"}>{label}</Toast.Title>
      <Toast.Action
        className={isAx ? "h-auto min-h-11 self-end" : ""}
        onPress={() => {
          toast.hide();
          try {
            onUndo();
          } catch (cause) {
            reportThrow(onError, cause, "ui.undoToast.undo");
          }
        }}>
        {actionLabel}
      </Toast.Action>
    </Toast>
  );
}
