import type PostHog from "posthog-react-native";
import type { PostHogOptions, PostHogPersistedProperty } from "posthog-react-native";
import { useEffect } from "react";

import { createBeforeSend, OPTED_OUT_EVENT, screenNameOf } from "#src/allowlist/before-send.ts";
import { assertRegistry } from "#src/registry/registry.ts";
import type { EventRegistry, PropRegistry, PropValue, PropValues } from "#src/registry/registry.ts";

/** The calls the Package makes on the app's PostHog client. */
export type AnalyticsClient = Pick<
  PostHog,
  "capture" | "flush" | "optIn" | "optOut" | "register" | "reset" | "screen" | "setPersonProperties"
>;

/** Where the app keeps the analytics switch. */
export type AnalyticsStorage = {
  read: () => boolean;
  write: (isEnabled: boolean) => void;
};

export type AnalyticsConfig<Events extends EventRegistry, Person extends PropRegistry> = {
  /** Every event the app sends and the props each carries; nothing else leaves the device. */
  events: Events;
  /** Stamped on every later event and set on the install's person profile. */
  personProperties: Person;
  /** Stamped on every event, the SDK's lifecycle events included. */
  environment: string;
  storage: AnalyticsStorage;
  /** Builds the app's client from these options, or returns `null` without a key. */
  createClient: (options: PostHogOptions) => AnalyticsClient | null;
};

/**
 * What a reset keeps: the build and version, so the lifecycle events do not fire as a fresh install,
 * and the described person, which a wipe of the app's data does not change.
 */
const KEPT_ON_RESET = ["installed_app_build", "installed_app_version", "props"] satisfies [
  `${PostHogPersistedProperty.InstalledAppBuild}`,
  `${PostHogPersistedProperty.InstalledAppVersion}`,
  `${PostHogPersistedProperty.Props}`,
];

/** The values of `properties` that are set; JSON, and so PostHog, has no `undefined`. */
function definedValues(
  properties: Readonly<Record<string, PropValue | undefined>>,
): Record<string, PropValue> {
  const defined: Record<string, PropValue> = {};
  for (const [key, value] of Object.entries(properties)) {
    if (value !== undefined) {
      defined[key] = value;
    }
  }
  return defined;
}

type PropsArgument<Props extends PropRegistry> = keyof Props extends never
  ? []
  : [props: PropValues<Props>];

export type Analytics<Events extends EventRegistry, Person extends PropRegistry> = {
  startAnalytics: () => void;
  track: <Name extends keyof Events & string>(
    event: Name,
    ...props: PropsArgument<Events[Name]>
  ) => void;
  describePerson: (properties: Partial<PropValues<Person>>) => void;
  useScreenTracking: (segments: readonly string[]) => void;
  turnAnalyticsOff: () => Promise<void>;
  turnAnalyticsOn: () => Promise<void>;
  resetAnalytics: () => Promise<void>;
};

export function createAnalytics<
  const Events extends EventRegistry,
  const Person extends PropRegistry,
>(config: AnalyticsConfig<Events, Person>): Analytics<Events, Person> {
  assertRegistry(config.events, config.personProperties);
  let client: AnalyticsClient | null = null;

  const startAnalytics: Analytics<Events, Person>["startAnalytics"] = () => {
    if (client || !config.storage.read()) {
      return;
    }

    client = config.createClient({
      // A profile per install, on the SDK's random id: the app never calls `identify()`.
      personProfiles: "always",
      captureAppLifecycleEvents: true,
      enableSessionReplay: false,
      disableSurveys: true,
      // Remote flags send the IP and the install's id, on a reset too.
      preloadFeatureFlags: false,
      sendFeatureFlagEvent: false,
      disableRemoteFeatureFlags: true,
      before_send: [createBeforeSend(config)],
    });
  };

  const capture = (event: string, props?: Readonly<Record<string, PropValue>>) => {
    // A Consumer App's Node test has no `__DEV__`, the global React Native sets.
    if (typeof __DEV__ !== "undefined" && __DEV__) {
      console.info(`[analytics] ${event}`, props ?? {});
    }

    client?.capture(event, props);
  };

  const track: Analytics<Events, Person>["track"] = (event, ...[props]) => {
    capture(event, props);
  };

  const describePerson: Analytics<Events, Person>["describePerson"] = (
    properties: Readonly<Record<string, PropValue | undefined>>,
  ) => {
    if (!client) {
      return;
    }

    const described = definedValues(properties);
    void client.register(described);
    // `false`: no feature flags to reload, so no `/flags` request goes out.
    client.setPersonProperties(described, undefined, false);
  };

  const useScreenTracking: Analytics<Events, Person>["useScreenTracking"] = (segments) => {
    // A string, so a new segments array with the same route does not send it again.
    const name = screenNameOf(segments);

    useEffect(() => {
      if (name !== null) {
        void client?.screen(name);
      }
    }, [name]);
  };

  const turnAnalyticsOff: Analytics<Events, Person>["turnAnalyticsOff"] = async () => {
    config.storage.write(false);
    if (!client) {
      return;
    }

    capture(OPTED_OUT_EVENT);
    try {
      await client.flush();
    } finally {
      await client.optOut();
    }
  };

  const turnAnalyticsOn: Analytics<Events, Person>["turnAnalyticsOn"] = async () => {
    config.storage.write(true);
    startAnalytics();
    // Clears the opt-out the SDK kept on disk, from this session's off or an earlier one's.
    await client?.optIn();
  };

  const resetAnalytics: Analytics<Events, Person>["resetAnalytics"] = async () => {
    if (!client) {
      return;
    }

    try {
      await client.flush();
    } catch {
      // Offline, the queue leaves under the new id rather than holding the reset back.
    }

    // SAFETY: `satisfies` holds each value to its enum member, which is that string at run time. The
    // enum itself is never imported: that loads React Native, which a Consumer App's Node test cannot.
    // oxlint-disable-next-line typescript/no-unsafe-enum-assignment, typescript/no-unsafe-type-assertion
    client.reset(KEPT_ON_RESET as PostHogPersistedProperty[]);

    // A reset clears the opt-out with the rest.
    if (!config.storage.read()) {
      await client.optOut();
    }
  };

  return {
    startAnalytics,
    track,
    describePerson,
    useScreenTracking,
    turnAnalyticsOff,
    turnAnalyticsOn,
    resetAnalytics,
  };
}
