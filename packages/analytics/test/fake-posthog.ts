import type { PostHogOptions } from "posthog-react-native";

import type { AnalyticsClient } from "#src/index.ts";

type BeforeSend = Exclude<NonNullable<PostHogOptions["before_send"]>, readonly object[]>;
export type CaptureEvent = Parameters<BeforeSend>[0];

/** A slice of what the SDK stamps on every event before `before_send` sees it. */
export const SDK_STAMP = { $lib: "posthog-react-native", $lib_version: "4.83.0" } as const;

export type FakePostHog = AnalyticsClient & {
  /** The options the Package built for the app's client. */
  readonly options: PostHogOptions;
  /** Each event the SDK would queue, as `before_send` left it. */
  readonly sent: CaptureEvent[];
  /** The calls that change what the SDK sends, in order. */
  readonly calls: string[];
  /** Makes `flush()` reject, as it does offline. */
  isOffline: boolean;
};

/**
 * A PostHog client that runs `before_send` as `posthog-react-native` does: every capture, screen
 * and person update passes the chain, `register()` stamps later events, an opt-out drops them, and
 * a reset clears the opt-out and every property it is not told to keep.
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
    isOffline: false,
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
      if (fake.isOffline) {
        throw new Error("Network request failed");
      }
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
