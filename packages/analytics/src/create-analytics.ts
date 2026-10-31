import type PostHog from "posthog-react-native";
import type { PostHogOptions } from "posthog-react-native";
import { useEffect } from "react";

import { createBeforeSend, screenNameOf } from "./before-send.ts";
import type { EventRegistry, PropRegistry, PropValue, PropValues } from "./registry.ts";

/** The calls the Package makes on the app's PostHog client. */
export type AnalyticsClient = Pick<
  PostHog,
  "capture" | "flush" | "optIn" | "optOut" | "register" | "reset" | "screen" | "setPersonProperties"
>;

export type AnalyticsConfig<Events extends EventRegistry, Person extends PropRegistry> = {
  events: Events;
  personProperties: Person;
  environment: string;
  isEnabled: () => boolean;
  setEnabled: (isEnabled: boolean) => void;
  createClient: (options: PostHogOptions) => AnalyticsClient | null;
};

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
};

export function createAnalytics<
  const Events extends EventRegistry,
  const Person extends PropRegistry,
>(config: AnalyticsConfig<Events, Person>): Analytics<Events, Person> {
  let client: AnalyticsClient | null = null;

  const startAnalytics: Analytics<Events, Person>["startAnalytics"] = () => {
    if (client || !config.isEnabled()) {
      return;
    }

    client = config.createClient({
      before_send: [createBeforeSend(config)],
    });
  };

  const track: Analytics<Events, Person>["track"] = (event, ...[props]) => {
    if (__DEV__) {
      console.info(`[analytics] ${event}`, props ?? {});
    }

    client?.capture(event, props);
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

  return { startAnalytics, track, describePerson, useScreenTracking };
}
