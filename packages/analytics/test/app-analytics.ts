import { createAnalytics } from "#src/index.ts";

import { createFakePostHog, SDK_STAMP } from "./fake-posthog.ts";
import type { FakePostHog } from "./fake-posthog.ts";

type AppAnalyticsOptions = {
  /** The switch as the app stored it. */
  isEnabled?: boolean;
  /** Whether the app has a PostHog key to build a client with. */
  hasKey?: boolean;
  /** What the app's storage throws as it writes the switch. */
  writeError?: Error;
};

/** An app's analytics as an app declares it, over the fake client and an in-memory switch. */
export function createAppAnalytics({
  isEnabled = true,
  hasKey = true,
  writeError,
}: AppAnalyticsOptions = {}) {
  const clients: FakePostHog[] = [];
  const stored = { isEnabled };

  const analytics = createAnalytics({
    events: {
      post_saved: {
        is_first: { kind: "boolean" },
        surface: { kind: "oneOf", values: ["onboarding", "composer"] },
        area_count: { kind: "integer" },
      },
      post_deleted: {},
    },
    personProperties: {
      is_premium: { kind: "boolean" },
      mode: { kind: "oneOf", values: ["guided", "free", "none"] },
    },
    environment: "preview",
    storage: {
      read: () => stored.isEnabled,
      write: (next) => {
        if (writeError) {
          throw writeError;
        }
        stored.isEnabled = next;
      },
    },
    createClient: (options) => {
      if (!hasKey) {
        return null;
      }
      const client = createFakePostHog(options);
      clients.push(client);
      return client;
    },
  });

  return {
    ...analytics,
    stored,
    clients,
    /** The one client the app built; throws when it built none. */
    client: (): FakePostHog => {
      const [client] = clients;
      if (!client) {
        throw new Error("The app built no PostHog client");
      }
      return client;
    },
  };
}

/** What every event the app's analytics sends keeps: the SDK's own props and its environment. */
export const STAMP = { ...SDK_STAMP, environment: "preview" };

/** The app's analytics, started, and the client it built, which the SDK captures through too. */
export function startedAnalytics() {
  const analytics = createAppAnalytics();
  analytics.startAnalytics();
  return { ...analytics, client: analytics.client() };
}
