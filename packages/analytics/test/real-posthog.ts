import { createRequire, registerHooks } from "node:module";

import type * as Sdk from "posthog-react-native";
import type { PostHogOptions } from "posthog-react-native";
import { vi } from "vite-plus/test";
import * as z from "zod/mini";

import { createAnalytics } from "#src/index.ts";

const wireEventSchema = z.object({
  uuid: z.string(),
  event: z.string(),
  distinct_id: z.string(),
  session_id: z.optional(z.string()),
  options: z.record(z.string(), z.unknown()),
  properties: z.record(z.string(), z.unknown()),
});
const bodySchema = z.object({ batch: z.array(wireEventSchema) });

/** An event as the SDK puts it in a request's body. */
type WireEvent = z.infer<typeof wireEventSchema>;

const requireHere = createRequire(import.meta.url);

type ReactNativeStandIn = { moveAppTo: (state: "active" | "background") => void };
export const reactNative: ReactNativeStandIn = requireHere("./react-native.cjs");

/** Loads the installed SDK with the stand-in in place of `react-native`, which Node cannot parse. */
function loadSdk(): typeof Sdk {
  const url = new URL("./react-native.cjs", import.meta.url).href;
  const hooks = registerHooks({
    resolve: (specifier, context, next) =>
      specifier === "react-native"
        ? { url, format: "commonjs", shortCircuit: true }
        : next(specifier, context),
  });
  try {
    const sdk: typeof Sdk = requireHere("posthog-react-native");
    return sdk;
  } finally {
    hooks.deregister();
  }
}

const { PostHog } = loadSdk();

/** Stands in for PostHog's server through `fetch`: keeps each event it takes, in order. */
function createServer() {
  const received: WireEvent[] = [];
  const urls: string[] = [];
  const server = { received, urls, isDown: false };

  vi.stubGlobal("fetch", async (url: string, init?: { body?: string }) => {
    urls.push(url);
    if (server.isDown) {
      throw new TypeError("Network request failed");
    }
    if (!url.endsWith("/i/v1/analytics/events")) {
      return Response.json({});
    }
    const { batch } = z.parse(bodySchema, JSON.parse(init?.body ?? ""));
    received.push(...batch);
    return Response.json({
      results: Object.fromEntries(batch.map(({ uuid }) => [uuid, { result: "ok" }])),
    });
  });

  return server;
}

/** An app's analytics over the installed SDK, started, and the server its events reach. */
export function startedOverSdk(overrides: PostHogOptions = {}) {
  const server = createServer();
  const stored = { isEnabled: true };
  const files = new Map<string, string>();
  const clients: Sdk.PostHog[] = [];

  const analytics = createAnalytics({
    events: {
      post_saved: {
        is_first: { kind: "boolean" },
        surface: { kind: "oneOf", values: ["onboarding", "composer"] },
      },
      post_deleted: {},
    },
    personProperties: { is_premium: { kind: "boolean" } },
    environment: "preview",
    storage: {
      read: () => stored.isEnabled,
      write: (next) => {
        stored.isEnabled = next;
      },
    },
    createClient: (options) => {
      const client = new PostHog("phc_made_up", {
        ...options,
        host: "https://posthog.invalid",
        // Node could gzip a body; React Native cannot without the SDK's native plugin.
        disableCompression: true,
        customAppProperties: { $app_version: "2.1.0", $app_build: "42", $os_name: "iOS" },
        customStorage: {
          getItem: (key) => files.get(key) ?? null,
          setItem: (key, value) => {
            files.set(key, value);
          },
        },
        ...overrides,
      });
      clients.push(client);
      return client;
    },
  });
  analytics.startAnalytics();

  const [client] = clients;
  if (!client) {
    throw new Error("The app built no PostHog client");
  }
  return {
    ...analytics,
    client,
    server,
    /** The events the server took under `name`. */
    sent: (name: string) => server.received.filter(({ event }) => event === name),
  };
}
