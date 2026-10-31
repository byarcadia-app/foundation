import { renderHook } from "@testing-library/react";
import { describe, expect, it } from "vite-plus/test";

import { createAppAnalytics } from "#test/app-analytics.ts";
import { SDK_STAMP } from "#test/fake-posthog.ts";

const STAMP = { ...SDK_STAMP, environment: "preview" };

function startedAnalytics() {
  const analytics = createAppAnalytics();
  analytics.startAnalytics();
  return { ...analytics, client: analytics.client() };
}

describe("useScreenTracking", () => {
  it("sends a screen named by its route template, groups kept", () => {
    const { client, useScreenTracking } = startedAnalytics();

    renderHook(() => {
      useScreenTracking(["(app)", "stats", "area", "[tag]", "[month]"]);
    });

    expect(client.sent).toEqual([
      {
        event: "$screen",
        properties: { ...STAMP, $screen_name: "(app)/stats/area/[tag]/[month]" },
      },
    ]);
  });

  it("sends one screen per route, however often it renders", () => {
    const { client, useScreenTracking } = startedAnalytics();
    const { rerender } = renderHook(
      ({ segments }) => {
        useScreenTracking(segments);
      },
      { initialProps: { segments: ["(app)", "(tabs)", "settings"] } },
    );

    rerender({ segments: ["(app)", "(tabs)", "settings"] });
    rerender({ segments: ["(app)", "post", "[id]"] });

    expect(client.sent.map(({ properties }) => properties?.$screen_name)).toEqual([
      "(app)/(tabs)/settings",
      "(app)/post/[id]",
    ]);
  });

  it("sends nothing for the root or a segment that is not a template", () => {
    const { client, useScreenTracking } = startedAnalytics();

    renderHook(() => {
      useScreenTracking([]);
      useScreenTracking(["(app)", "Moja rodzina"]);
    });

    expect(client.sent).toEqual([]);
  });

  it("sends nothing before the client is built", () => {
    const { clients, useScreenTracking } = createAppAnalytics({ isEnabled: false });

    renderHook(() => {
      useScreenTracking(["(app)", "(tabs)", "settings"]);
    });

    expect(clients).toEqual([]);
  });
});

describe("a screen name in the allowlist", () => {
  it("is kept on the events after the screen", () => {
    const { client } = startedAnalytics();

    client.capture("post_deleted", { $screen_name: "(app)/(tabs)/settings" });

    expect(client.sent).toEqual([
      { event: "post_deleted", properties: { ...STAMP, $screen_name: "(app)/(tabs)/settings" } },
    ]);
  });

  it("is cut when it is not a route template", () => {
    const { client } = startedAnalytics();

    for (const name of ["Moja rodzina", "/stats/area/12/2026-10", "(app)/stats/area/Joga", ""]) {
      void client.screen(name);
    }

    expect(client.sent).toEqual(
      Array.from({ length: 4 }, () => ({ event: "$screen", properties: STAMP })),
    );
  });
});
