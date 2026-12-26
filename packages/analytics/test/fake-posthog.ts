import type { PostHogOptions } from "posthog-react-native";

import type { CaptureEvent } from "#src/allowlist/before-send.ts";
import type { AnalyticsClient } from "#src/index.ts";

/** A slice of what the SDK stamps on every event before `before_send` sees it. */
export const SDK_STAMP = { $lib: "posthog-react-native", $lib_version: "5.5.0" } as const;

export type FakePostHog = AnalyticsClient & {
  /** The options the Package built for the app's client. */
  readonly options: PostHogOptions;
  /** Each event the SDK would queue, as `before_send` left it. */
  readonly sent: CaptureEvent[];
  /** The calls that change what the SDK sends, in order. */
  readonly calls: string[];
  /** Makes `flush()` reject. Offline, the SDK's resolves and keeps the queue. */
  isFlushFailing: boolean;
};

/**
 * A PostHog client that runs `before_send` as `posthog-react-native` does: `register()` stamps later
 * events, an opt-out drops them, and a reset clears both, but for the properties it is told to keep.
 * `real-posthog.ts` runs the SDK itself.
 */
export function createFakePostHog(options: PostHogOptions): FakePostHog {
  const beforeSend = [options.before_send ?? []].flat();
  let registered: CaptureEvent["properties"] = {};
  let isOptedOut = false;

  const enqueue = (captured: CaptureEvent) => {
    fake.calls.push(`capture ${captured.event}`);
    if (isOptedOut) {
      return;
    }

    let result: CaptureEvent | null = captured;
    for (const link of beforeSend) {
      result = link(result);
      if (result === null) {
        return;
      }
    }
    fake.sent.push(result);
  };

  const stamped = (properties: CaptureEvent["properties"]) => ({
    ...SDK_STAMP,
    ...registered,
    ...properties,
  });

  const fake: FakePostHog = {
    options,
    sent: [],
    calls: [],
    isFlushFailing: false,
    capture: (event, properties) => {
      enqueue({ event, properties: stamped(properties) });
    },
    screen: async (name, properties) => {
      enqueue({ event: "$screen", properties: stamped({ ...properties, $screen_name: name }) });
    },
    register: async (properties) => {
      fake.calls.push("register");
      registered = { ...registered, ...properties };
    },
    setPersonProperties: (set = {}, setOnce = {}) => {
      enqueue({
        event: "$set",
        properties: stamped({ $set: set, $set_once: setOnce }),
        $set: set,
        $set_once: setOnce,
      });
    },
    flush: async () => {
      fake.calls.push("flush");
      if (fake.isFlushFailing) {
        throw new Error("The flush failed");
      }
    },
    setPersistedProperty: (key, value) => {
      fake.calls.push(`set ${key} ${String(value)}`);
    },
    optOut: async () => {
      fake.calls.push("optOut");
      isOptedOut = true;
    },
    optIn: async () => {
      fake.calls.push("optIn");
      isOptedOut = false;
    },
    reset: (propertiesToKeep = []) => {
      const kept = propertiesToKeep.map(String);
      fake.calls.push(`reset ${kept.join(" ")}`);
      isOptedOut = false;
      if (!kept.includes("props")) {
        registered = {};
      }
    },
  };

  return fake;
}
