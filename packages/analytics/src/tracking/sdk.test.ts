// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vite-plus/test";

import { reactNative, startedOverSdk } from "#test/real-posthog.ts";

type App = ReturnType<typeof startedOverSdk>;

const apps: App[] = [];

/** The app started over the installed SDK, with its launch events captured. */
async function launched(...options: Parameters<typeof startedOverSdk>): Promise<App> {
  const app = startedOverSdk(...options);
  apps.push(app);
  await app.client.ready();
  await vi.advanceTimersByTimeAsync(0);
  return app;
}

beforeEach(() => {
  // The SDK's flush and resend timers run on the test's clock.
  vi.useFakeTimers();
  vi.spyOn(console, "warn").mockReturnValue(undefined);
});

afterEach(async () => {
  for (const { client } of apps.splice(0)) {
    const closed = client.shutdown(0).catch(() => undefined);
    await vi.runOnlyPendingTimersAsync();
    await closed;
  }
  reactNative.moveAppTo("active");
  vi.useRealTimers();
});

describe("an event the SDK sends", () => {
  it("carries its declared props, the SDK's own and the environment, and nothing else", async () => {
    const { client, sent, track } = await launched();

    track("post_saved", { is_first: true, surface: "composer" });
    client.capture("post_saved", { surface: "Moja rodzina", note: "Mama zadzwoniła" });
    client.capture("post_published", { note: "Mama zadzwoniła" });
    await client.flush();

    const stamp = {
      $lib: "posthog-react-native",
      $lib_version: expect.any(String),
      $app_version: "2.1.0",
      $app_build: "42",
      $os_name: "iOS",
      $screen_height: 874,
      $screen_width: 402,
      $is_identified: false,
      $geoip_disable: true,
      environment: "preview",
    };
    expect(sent("post_saved").map(({ properties }) => properties)).toEqual([
      { ...stamp, is_first: true, surface: "composer" },
      stamp,
    ]);
    expect(sent("post_saved")[0]?.session_id).toEqual(expect.any(String));
    expect(sent("post_published")).toEqual([]);
  });

  it("cuts a value tracked under a name the SDK stamps", async () => {
    const { client, sent, track } = await launched();
    const props = {
      is_first: true,
      surface: "composer",
      $app_version: "Mama",
      $locale: "Mama",
      $session_id: "Mama",
    } as const;

    track("post_saved", props);
    await client.flush();

    const [event] = sent("post_saved");
    expect(event?.properties).toMatchObject({ is_first: true, $app_version: "2.1.0" });
    expect(JSON.stringify(event)).not.toContain("Mama");
  });

  it("takes no text as its session from a registered property", async () => {
    const { client, sent, track } = await launched();

    await client.register({ $session_id: "Mama" });
    track("post_deleted");
    await client.flush();

    expect(sent("post_deleted")).toHaveLength(1);
    expect(sent("post_deleted")[0]?.session_id).toBeUndefined();
  });

  it("carries no option a call passes", async () => {
    const { client, sent } = await launched();

    client.capture("post_deleted", {}, { options: { product_tour_id: "Mama zadzwoniła" } });
    client.capture("post_deleted", { $product_tour_id: "Mama zadzwoniła" });
    await client.flush();

    expect(sent("post_deleted").map(({ options }) => options)).toEqual([{}, {}]);
  });

  it("carries no null prop, and stays", async () => {
    const { client, sent } = await launched();

    client.capture("post_saved", { is_first: null, $app_version: null });
    await client.flush();

    const [event] = sent("post_saved");
    expect(event).toBeDefined();
    expect(event?.properties).not.toHaveProperty("is_first");
    expect(event?.properties).not.toHaveProperty("$app_version");
  });

  it("is never an AI event, which has an endpoint of its own", async () => {
    const { client, server } = await launched();

    client.captureAi("$ai_generation", { $ai_input: "Mama zadzwoniła" });
    await client.flush();

    expect(server.urls.filter((url) => url.includes("/ai/"))).toEqual([]);
  });
});

describe("the person", () => {
  it("has a profile, though the app identifies nobody", async () => {
    const { client, sent, track } = await launched();

    track("post_deleted");
    await client.flush();

    expect(sent("post_deleted").map(({ options }) => options)).toEqual([{}]);
  });

  it("has none when the app turns profiles off after the spread", async () => {
    const { client, sent, track } = await launched({ personProfiles: "never" });

    track("post_deleted");
    await client.flush();

    expect(sent("post_deleted").map(({ options }) => options)).toEqual([
      { process_person_profile: false },
    ]);
  });

  it("is described by a `$set`, and on every later event", async () => {
    const { client, describePerson, sent, track } = await launched();

    describePerson({ is_premium: true });
    track("post_deleted");
    await client.flush();

    expect(sent("$set")[0]?.properties).toMatchObject({ $set: { is_premium: true } });
    expect(sent("post_deleted")[0]?.properties).toMatchObject({ is_premium: true });
  });

  it("loses nothing to an undefined property", async () => {
    const { client, describePerson, sent, track } = await launched();
    describePerson({ is_premium: true });
    // What an app without `exactOptionalPropertyTypes` may pass.
    const unset: object = { is_premium: undefined };

    describePerson(unset);
    track("post_deleted");
    await client.flush();

    expect(sent("$set")).toHaveLength(1);
    expect(sent("post_deleted")[0]?.properties).toMatchObject({ is_premium: true });
  });

  it("never replaces a prop the SDK stamps", async () => {
    const { client, describePerson, sent, track } = await launched();
    const undeclared: object = { is_premium: true, $app_version: "Mama", $session_id: "Mama" };

    describePerson(undeclared);
    track("post_deleted");
    await client.flush();

    const [event] = sent("post_deleted");
    expect(event?.properties).toMatchObject({ is_premium: true, $app_version: "2.1.0" });
    expect(event?.session_id).not.toBe("Mama");
  });
});

describe("the lifecycle", () => {
  it("tells a launch from a return, without the deep link", async () => {
    const { client, sent } = await launched();

    reactNative.moveAppTo("background");
    reactNative.moveAppTo("active");
    await client.flush();

    const opened = sent("Application Opened").map(({ properties }) => properties);
    expect(opened.map((properties) => properties.from_background)).toEqual([false, true]);
    for (const properties of opened) {
      expect(properties).not.toHaveProperty("url");
    }
    expect(sent("Application Installed")).toHaveLength(1);
    expect(sent("Application Backgrounded")).toHaveLength(1);
  });
});

/** An event of the app, the ones the SDK sends by itself, and the switch's last. */
const sendEachKind = async ({ client, describePerson, track, turnAnalyticsOff }: App) => {
  describePerson({ is_premium: true });
  track("post_deleted");
  await client.screen("(app)/post/[id]");
  reactNative.moveAppTo("background");
  reactNative.moveAppTo("active");
  await turnAnalyticsOff();
};
const eachKind = [
  "Application Installed",
  "Application Opened",
  "Application Backgrounded",
  "$set",
  "post_deleted",
  "$screen",
  "analytics_opted_out",
];

describe("the lookup of a place by IP", () => {
  it("is marked off on every event", async () => {
    const app = await launched();

    await sendEachKind(app);

    const { received } = app.server;
    expect(received.map(({ event }) => event)).toEqual(expect.arrayContaining(eachKind));
    expect(received.filter(({ properties }) => properties.$geoip_disable !== true)).toEqual([]);
  });

  it("carries no mark once the app turns it on after the spread", async () => {
    const app = await launched({ disableGeoip: false });

    await sendEachKind(app);

    const { received } = app.server;
    expect(received.map(({ event }) => event)).toEqual(expect.arrayContaining(eachKind));
    expect(received.filter(({ properties }) => "$geoip_disable" in properties)).toEqual([]);
  });
});

describe("opting out", () => {
  it("sends analytics_opted_out last, and nothing after it", async () => {
    const { client, server, track, turnAnalyticsOff } = await launched();

    await turnAnalyticsOff();
    track("post_deleted");
    reactNative.moveAppTo("background");
    await client.flush();
    await vi.advanceTimersByTimeAsync(120_000);

    expect(server.received.at(-1)?.event).toBe("analytics_opted_out");
  });

  it("stops an event tracked while the last flush is under way", async () => {
    const { sent, server, track, turnAnalyticsOff } = await launched();

    const turnedOff = turnAnalyticsOff();
    track("post_deleted");
    reactNative.moveAppTo("background");
    await turnedOff;
    await vi.advanceTimersByTimeAsync(120_000);

    expect(sent("analytics_opted_out")).toHaveLength(1);
    expect(server.received.at(-1)?.event).toBe("analytics_opted_out");
  });

  it("before the SDK is ready, still sends analytics_opted_out and stops the rest", async () => {
    const app = startedOverSdk();
    apps.push(app);

    const turnedOff = app.turnAnalyticsOff();
    app.track("post_deleted");
    await vi.advanceTimersByTimeAsync(0);
    await turnedOff;
    await vi.advanceTimersByTimeAsync(120_000);

    expect(app.sent("analytics_opted_out")).toHaveLength(1);
    expect(app.sent("post_deleted")).toEqual([]);
  });

  it("gives way to a turn back on during the last flush", async () => {
    const { client, sent, track, turnAnalyticsOff, turnAnalyticsOn } = await launched();

    const turnedOff = turnAnalyticsOff();
    await turnAnalyticsOn();
    await turnedOff;
    track("post_deleted");
    await client.flush();

    expect(sent("post_deleted")).toHaveLength(1);
  });

  it("offline, sends nothing once the network is back", async () => {
    const { client, server, track, turnAnalyticsOff } = await launched();
    server.isDown = true;
    track("post_deleted");

    await turnAnalyticsOff();
    server.isDown = false;
    await vi.advanceTimersByTimeAsync(120_000);
    reactNative.moveAppTo("background");
    await client.flush();

    expect(server.received).toEqual([]);
  });

  it("holds through a reset, and ends as analytics is turned on", async () => {
    const { client, resetAnalytics, sent, track, turnAnalyticsOff, turnAnalyticsOn } =
      await launched();
    await turnAnalyticsOff();

    await resetAnalytics();
    track("post_deleted");
    await client.flush();
    expect(sent("post_deleted")).toEqual([]);

    await turnAnalyticsOn();
    track("post_deleted");
    await client.flush();
    expect(sent("post_deleted")).toHaveLength(1);
  });
});

describe("a reset", () => {
  it("gives the install a new id and keeps the described person", async () => {
    const { client, describePerson, resetAnalytics, sent, track } = await launched();
    describePerson({ is_premium: true });
    track("post_deleted");

    await resetAnalytics();
    track("post_deleted");
    await client.flush();

    const [before, after] = sent("post_deleted");
    expect(after?.distinct_id).not.toBe(before?.distinct_id);
    expect(after?.properties).toMatchObject({ is_premium: true });
  });

  it("offline, still sends what was queued, under the id it was captured with", async () => {
    const { client, resetAnalytics, sent, server, track } = await launched();
    const id = client.getDistinctId();
    server.isDown = true;
    track("post_deleted");

    await resetAnalytics();
    server.isDown = false;
    await vi.advanceTimersByTimeAsync(120_000);

    expect(sent("post_deleted").map((event) => event.distinct_id)).toEqual([id]);
    expect(client.getDistinctId()).not.toBe(id);
  });
});
