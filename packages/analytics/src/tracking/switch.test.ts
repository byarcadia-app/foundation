import { describe, expect, it } from "vite-plus/test";

import { createAppAnalytics } from "#test/app-analytics.ts";

describe("startAnalytics", () => {
  it("builds no client while the switch is off, so nothing is sent", () => {
    const { startAnalytics, track, clients } = createAppAnalytics({ isEnabled: false });

    startAnalytics();
    track("post_deleted");

    expect(clients).toEqual([]);
  });

  it("builds the client with the allowlist and no replay, surveys, feature flags or lookup by IP", () => {
    const { startAnalytics, client } = createAppAnalytics();

    startAnalytics();

    expect(client().options).toEqual({
      personProfiles: "always",
      captureAppLifecycleEvents: true,
      enableSessionReplay: false,
      disableSurveys: true,
      preloadFeatureFlags: false,
      sendFeatureFlagEvent: false,
      disableRemoteFeatureFlags: true,
      disableGeoip: true,
      before_send: [expect.any(Function)],
    });
  });

  it("builds the client once, however often it starts", () => {
    const { startAnalytics, clients } = createAppAnalytics();

    startAnalytics();
    startAnalytics();

    expect(clients).toHaveLength(1);
  });

  it("tracks nothing, and throws nothing, when the app has no key", () => {
    const { startAnalytics, track } = createAppAnalytics({ hasKey: false });

    startAnalytics();

    expect(() => {
      track("post_deleted");
    }).not.toThrow();
  });
});

describe("turnAnalyticsOff", () => {
  it("stores the switch off, sends analytics_opted_out, opts out, then drops what a flush left", async () => {
    const { startAnalytics, turnAnalyticsOff, stored, client } = createAppAnalytics();
    startAnalytics();

    await turnAnalyticsOff();

    expect(stored.isEnabled).toBe(false);
    expect(client().calls).toEqual([
      "capture analytics_opted_out",
      "optOut",
      "flush",
      "set queue null",
    ]);
    expect(client().sent.map(({ event }) => event)).toEqual(["analytics_opted_out"]);
  });

  it("drops every event tracked after it", async () => {
    const { startAnalytics, turnAnalyticsOff, track, client } = createAppAnalytics();
    startAnalytics();
    await turnAnalyticsOff();

    track("post_deleted");

    expect(client().sent.map(({ event }) => event)).toEqual(["analytics_opted_out"]);
  });

  it("opts out when the flush rejects, and rejects with the failure", async () => {
    const { startAnalytics, turnAnalyticsOff, client } = createAppAnalytics();
    startAnalytics();
    client().isFlushFailing = true;

    await expect(turnAnalyticsOff()).rejects.toThrow("The flush failed");
    expect(client().calls.slice(-3)).toEqual(["optOut", "flush", "set queue null"]);
  });

  it("rejects, and stays on, when the app's storage throws", async () => {
    const { startAnalytics, turnAnalyticsOff, stored, client } = createAppAnalytics({
      writeError: new Error("Storage is locked"),
    });
    startAnalytics();

    await expect(turnAnalyticsOff()).rejects.toThrow("Storage is locked");
    expect(stored.isEnabled).toBe(true);
    expect(client().calls).toEqual([]);
  });

  it("stores the switch off when no client was built", async () => {
    const { turnAnalyticsOff, stored, clients } = createAppAnalytics();

    await turnAnalyticsOff();

    expect(stored.isEnabled).toBe(false);
    expect(clients).toEqual([]);
  });
});

describe("turnAnalyticsOn", () => {
  it("stores the switch on and builds the client the launch did not", async () => {
    const { startAnalytics, turnAnalyticsOn, track, stored, client } = createAppAnalytics({
      isEnabled: false,
    });
    startAnalytics();

    await turnAnalyticsOn();
    track("post_deleted");

    expect(stored.isEnabled).toBe(true);
    expect(client().sent.map(({ event }) => event)).toEqual(["post_deleted"]);
  });

  it("opts the client back in after an off in the same session", async () => {
    const { startAnalytics, turnAnalyticsOff, turnAnalyticsOn, track, clients, client } =
      createAppAnalytics();
    startAnalytics();
    await turnAnalyticsOff();

    await turnAnalyticsOn();
    track("post_deleted");

    expect(clients).toHaveLength(1);
    expect(client().calls.at(-2)).toBe("optIn");
    expect(client().sent.map(({ event }) => event)).toEqual([
      "analytics_opted_out",
      "post_deleted",
    ]);
  });

  it("stores the switch on, and throws nothing, when the app has no key", async () => {
    const { turnAnalyticsOn, stored } = createAppAnalytics({ isEnabled: false, hasKey: false });

    await turnAnalyticsOn();

    expect(stored.isEnabled).toBe(true);
  });
});

describe("resetAnalytics", () => {
  it("flushes, then resets, keeping the install's build and version and the described person", async () => {
    const { startAnalytics, resetAnalytics, client } = createAppAnalytics();
    startAnalytics();

    await resetAnalytics();

    expect(client().calls).toEqual([
      "flush",
      "reset installed_app_build installed_app_version props",
    ]);
  });

  it("resets when the flush rejects", async () => {
    const { startAnalytics, resetAnalytics, client } = createAppAnalytics();
    startAnalytics();
    client().isFlushFailing = true;

    await resetAnalytics();

    expect(client().calls.at(-1)).toBe("reset installed_app_build installed_app_version props");
  });

  it("puts back the opt-out the reset clears while the switch is off", async () => {
    const { startAnalytics, turnAnalyticsOff, resetAnalytics, track, client } =
      createAppAnalytics();
    startAnalytics();
    await turnAnalyticsOff();

    await resetAnalytics();
    track("post_deleted");

    expect(client().calls.slice(-3)).toEqual([
      "reset installed_app_build installed_app_version props",
      "optOut",
      "capture post_deleted",
    ]);
    expect(client().sent.map(({ event }) => event)).toEqual(["analytics_opted_out"]);
  });

  it("does nothing when no client was built", async () => {
    const { resetAnalytics } = createAppAnalytics({ isEnabled: false });

    await expect(resetAnalytics()).resolves.toBeUndefined();
  });
});
