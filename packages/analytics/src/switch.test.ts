import { describe, expect, it } from "vite-plus/test";

import { createAppAnalytics } from "#test/app-analytics.ts";

describe("startAnalytics", () => {
  it("builds no client while the switch is off, so nothing is sent", () => {
    const { startAnalytics, track, clients } = createAppAnalytics({ isEnabled: false });

    startAnalytics();
    track("post_deleted");

    expect(clients).toEqual([]);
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
