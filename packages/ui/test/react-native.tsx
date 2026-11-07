import type { ReactElement, ReactNode } from "react";
import type { LayoutChangeEvent } from "react-native";

type SettingEvent = "reduceMotionChanged" | "reduceTransparencyChanged";

type Listener = (isEnabled: boolean) => void;

const isEnabled: Record<SettingEvent, boolean> = {
  reduceMotionChanged: false,
  reduceTransparencyChanged: false,
};

const listeners: Record<SettingEvent, Set<Listener>> = {
  reduceMotionChanged: new Set(),
  reduceTransparencyChanged: new Set(),
};

/** The slice of react-native's `AccessibilityInfo` that `accessibility` calls, as iOS answers it. */
export const AccessibilityInfo = {
  isReduceMotionEnabled: (): Promise<boolean> => Promise.resolve(isEnabled.reduceMotionChanged),
  isReduceTransparencyEnabled: (): Promise<boolean> =>
    Promise.resolve(isEnabled.reduceTransparencyChanged),
  addEventListener: (event: SettingEvent, listener: Listener): { remove: () => void } => {
    listeners[event].add(listener);
    return {
      remove: () => {
        listeners[event].delete(listener);
      },
    };
  },
};

/** What iOS does when the person flips a setting: the next read answers it, and every listener hears it. */
export function setSystemSetting(event: SettingEvent, next: boolean): void {
  isEnabled[event] = next;
  for (const listener of listeners[event]) {
    listener(next);
  }
}

type ViewProps = {
  children?: ReactNode;
  className?: string;
  pointerEvents?: string;
  testID?: string;
  /** Taken and never drawn, as `onLayout` never fires: no test measures a view. */
  style?: unknown;
  onLayout?: (event: LayoutChangeEvent) => void;
};

/** An iPhone 16's window. */
export function useWindowDimensions(): { width: number; height: number } {
  return { width: 393, height: 852 };
}

/** A host view, drawn as a `div` that keeps its class and `testID`. */
export function View({ children, className, pointerEvents, testID }: ViewProps): ReactElement {
  return (
    <div className={className} data-pointer-events={pointerEvents} data-testid={testID}>
      {children}
    </div>
  );
}

type PressableProps = ViewProps & {
  disabled?: boolean;
  onPress?: () => void;
  accessibilityRole?: "button";
  accessibilityLabel?: string;
  accessibilityState?: { disabled?: boolean };
};

/** A `Pressable` as iOS runs it: a disabled one takes no press, and its label names the button. */
export function Pressable({
  children,
  className,
  disabled = false,
  onPress,
  accessibilityLabel,
  testID,
}: PressableProps): ReactElement {
  return (
    <button
      type="button"
      className={className}
      aria-label={accessibilityLabel}
      aria-disabled={disabled}
      data-testid={testID}
      onClick={() => {
        if (!disabled) {
          onPress?.();
        }
      }}>
      {children}
    </button>
  );
}
