import { useEffect, useRef, useState } from "react";
import { AccessibilityInfo } from "react-native";

import { rethrowLater } from "#src/provider/rethrow-later.ts";
import type { UiOperation } from "#src/provider/ui-operation.ts";
import { useUiErrorHandler } from "#src/provider/ui-provider.tsx";

/** The event React Native fires when a setting changes, which names the setting here. */
export type SettingEvent = "reduceMotionChanged" | "reduceTransparencyChanged";

const reads: Record<SettingEvent, () => Promise<boolean>> = {
  reduceMotionChanged: () => AccessibilityInfo.isReduceMotionEnabled(),
  reduceTransparencyChanged: () => AccessibilityInfo.isReduceTransparencyEnabled(),
};

/** What `UiProvider`'s `onError` receives as `operation` when a read of the setting rejects. */
const operations: Record<SettingEvent, UiOperation> = {
  reduceMotionChanged: "ui.reduceMotion.read",
  reduceTransparencyChanged: "ui.reduceTransparency.read",
};

/**
 * A hook that reads one system setting and follows its changes, from the last value the session read
 * or heard, or from `initial`. A rejected read keeps that value and reaches `UiProvider`'s
 * `onError`, or is dropped without one.
 */
export function createSystemSetting(event: SettingEvent): (initial: boolean) => boolean {
  // Module scope on purpose: it mirrors device-wide system state, which every mount of the hook
  // shares, so a later mount starts from the value an earlier one read or heard.
  let lastKnown: boolean | undefined;

  return function useSystemSetting(initial) {
    const [isEnabled, setIsEnabled] = useState(lastKnown ?? initial);
    const onError = useUiErrorHandler();
    const latestOnError = useRef(onError);
    useEffect(() => {
      latestOnError.current = onError;
    });

    useEffect(() => {
      let hasHeardChange = false;

      const report = (cause: unknown) => {
        const handler = latestOnError.current;
        // A rejected read is the platform's answer, not the app's bug: without an `onError` it is
        // dropped, as ADR 0007 says of a call nobody awaits.
        if (handler === undefined) {
          return;
        }
        try {
          handler(cause, { operation: operations[event] });
        } catch (thrown) {
          rethrowLater(thrown);
        }
      };

      const read = async () => {
        let answer: boolean;
        try {
          answer = await reads[event]();
        } catch (cause) {
          report(cause);
          return;
        }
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
