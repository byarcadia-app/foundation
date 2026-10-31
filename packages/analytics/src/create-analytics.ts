import type PostHog from "posthog-react-native";
import type { PostHogOptions } from "posthog-react-native";

import { createBeforeSend } from "./before-send.ts";
import type { EventRegistry, PropRegistry, PropValues } from "./registry.ts";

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

type PropsArgument<Props extends PropRegistry> = keyof Props extends never
  ? []
  : [props: PropValues<Props>];

export type Analytics<Events extends EventRegistry> = {
  startAnalytics: () => void;
  track: <Name extends keyof Events & string>(
    event: Name,
    ...props: PropsArgument<Events[Name]>
  ) => void;
};

export function createAnalytics<
  const Events extends EventRegistry,
  const Person extends PropRegistry,
>(config: AnalyticsConfig<Events, Person>): Analytics<Events> {
  let client: AnalyticsClient | null = null;

  const startAnalytics: Analytics<Events>["startAnalytics"] = () => {
    if (client || !config.isEnabled()) {
      return;
    }

    client = config.createClient({
      before_send: [createBeforeSend(config.events, config.personProperties)],
    });
  };

  const track: Analytics<Events>["track"] = (event, ...[props]) => {
    if (__DEV__) {
      console.info(`[analytics] ${event}`, props ?? {});
    }

    client?.capture(event, props);
  };

  return { startAnalytics, track };
}
