import type PostHog from "posthog-react-native";
import type { PostHogOptions, PostHogPersistedProperty } from "posthog-react-native";
import { useEffect } from "react";

import {
  createBeforeSend,
  createPropFilter,
  OPTED_OUT_EVENT,
  screenNameOf,
} from "#src/allowlist/before-send.ts";
import { assertRegistry } from "#src/registry/registry.ts";
import type { EventRegistry, PropRegistry, PropValue, PropValues } from "#src/registry/registry.ts";

/** The calls the Package makes on the app's PostHog client. */
export type AnalyticsClient = Pick<
  PostHog,
  | "capture"
  | "flush"
  | "optIn"
  | "optOut"
  | "register"
  | "reset"
  | "screen"
  | "setPersistedProperty"
  | "setPersonProperties"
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
const KEPT_ON_RESET = [
  persistedKey("installed_app_build"),
  persistedKey("installed_app_version"),
  persistedKey("props"),
];

/** Where the SDK keeps the events it has not delivered. */
const QUEUE_KEY = persistedKey("queue");

/** The SDK's enum member for a key it stores under. */
function persistedKey(key: `${PostHogPersistedProperty}`): PostHogPersistedProperty {
  // SAFETY: the parameter holds `key` to a member's value, which is that string at run time. The enum
  // itself is never imported: that loads React Native, which a Consumer App's Node test cannot.
  // oxlint-disable-next-line typescript/no-unsafe-enum-assignment, typescript/no-unsafe-type-assertion
  return key as PostHogPersistedProperty;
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
  const keepDeclaredPerson = createPropFilter(config.personProperties);
  const keepDeclaredProps = new Map(
    Object.entries(config.events).map(([event, props]) => [event, createPropFilter(props)]),
  );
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
      // PostHog would store the city and coordinates of the IP, on the event and the profile.
      disableGeoip: true,
      before_send: [createBeforeSend(config)],
    });
  };

  const capture = (event: string, props?: Readonly<Record<string, PropValue>>) => {
    // A Consumer App's Node test has no `__DEV__`, the global React Native sets.
    if (typeof __DEV__ !== "undefined" && __DEV__) {
      console.info(`[analytics] ${event}`, props ?? {});
    }

    // The allowlist cannot tell a tracked `$app_version` from the SDK's own, which it replaces.
    client?.capture(event, props && keepDeclaredProps.get(event)?.(props));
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

    const described = keepDeclaredPerson(properties);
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
      // Before the flush, which an opt-out does not stop, so nothing captured meanwhile joins it.
      await client.optOut();
      await client.flush();
    } finally {
      // The SDK sends what a flush left, offline for one, again on a timer an opt-out does not stop.
      client.setPersistedProperty(QUEUE_KEY, null);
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
      // A failed flush does not hold the reset back: the queue leaves later, under the old id.
    }

    client.reset(KEPT_ON_RESET);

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
