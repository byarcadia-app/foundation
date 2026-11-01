import type { SettingEvent } from "#src/system-setting.ts";

type Listener = (isEnabled: boolean) => void;

const isEnabled: Record<SettingEvent, boolean> = {
  reduceMotionChanged: false,
  reduceTransparencyChanged: false,
};

const listeners: Record<SettingEvent, Set<Listener>> = {
  reduceMotionChanged: new Set(),
  reduceTransparencyChanged: new Set(),
};

/** The slice of react-native's `AccessibilityInfo` the Package calls, as iOS answers it. */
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

/** How many listeners the setting has: none once every hook that reads it has unmounted. */
export function listenerCount(event: SettingEvent): number {
  return listeners[event].size;
}
