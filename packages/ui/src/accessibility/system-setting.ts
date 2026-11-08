import { useEffect, useState } from "react";
import { AccessibilityInfo } from "react-native";

/** The event React Native fires when a setting changes, which names the setting here. */
export type SettingEvent = "reduceMotionChanged" | "reduceTransparencyChanged";

const reads: Record<SettingEvent, () => Promise<boolean>> = {
  reduceMotionChanged: () => AccessibilityInfo.isReduceMotionEnabled(),
  reduceTransparencyChanged: () => AccessibilityInfo.isReduceTransparencyEnabled(),
};

/**
 * A hook that reads one system setting and follows its changes. A mount starts from the last value
 * the session read or heard, or from the hook's `initial` value before the first answer.
 */
export function createSystemSetting(event: SettingEvent): (initial: boolean) => boolean {
  let lastKnown: boolean | undefined;

  return function useSystemSetting(initial) {
    const [isEnabled, setIsEnabled] = useState(lastKnown ?? initial);

    useEffect(() => {
      let hasHeardChange = false;

      const read = async () => {
        const answer = await reads[event]();
        // A change heard while the read was in flight is newer than its answer.
        if (!hasHeardChange) {
          lastKnown = answer;
          setIsEnabled(answer);
        }
      };

      void read();

      const subscription = AccessibilityInfo.addEventListener(event, (next: boolean) => {
        hasHeardChange = true;
        lastKnown = next;
        setIsEnabled(next);
      });

      return () => {
        subscription.remove();
      };
    }, []);

    return isEnabled;
  };
}
