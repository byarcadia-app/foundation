import { describe, expect, it } from "vite-plus/test";

import { createAppAnalytics } from "#test/app-analytics.ts";
import { SDK_STAMP } from "#test/fake-posthog.ts";
import type { FakePostHog } from "#test/fake-posthog.ts";

/** The app's started analytics and the client it built, which the SDK captures through too. */
function startedAnalytics() {
  const analytics = createAppAnalytics();
  analytics.startAnalytics();
  return { ...analytics, client: analytics.client() };
}

/** What every sent event keeps: the SDK's own props and the app's environment. */
const STAMP = { ...SDK_STAMP, environment: "preview" };

/** The properties of each event the client would queue. */
const sentProperties = (client: FakePostHog) => client.sent.map(({ properties }) => properties);

describe("events outside the allowlist", () => {
  for (const event of [
    "$exception",
    "$feature_flag_called",
    "$identify",
    "survey shown",
    "post_published",
  ]) {
    it(`drops "${event}"`, () => {
      const { client } = startedAnalytics();

      client.capture(event, { post_id: "12" });

      expect(client.sent).toEqual([]);
    });
  }
});

describe("a registry event", () => {
  it("keeps the SDK's own props and cuts a prop the event does not declare", () => {
    const { client } = startedAnalytics();

    client.capture("post_deleted", { note: "Mama zadzwoniła", $geoip_city_name: "Kraków" });

    expect(client.sent).toEqual([{ event: "post_deleted", properties: { ...STAMP } }]);
  });

  it("keeps a listed literal, a boolean and an integer", () => {
    const { client } = startedAnalytics();

    client.capture("post_saved", { is_first: false, surface: "onboarding", area_count: 7 });

    expect(sentProperties(client)).toEqual([
      { ...STAMP, is_first: false, surface: "onboarding", area_count: 7 },
    ]);
  });

  it("cuts an unlisted literal, a string boolean and a fraction", () => {
    const { client } = startedAnalytics();

    client.capture("post_saved", { is_first: "true", surface: "Moja rodzina", area_count: 1.5 });
    client.capture("post_saved", { area_count: "7" });

    expect(sentProperties(client)).toEqual([{ ...STAMP }, { ...STAMP }]);
  });

  it("keeps a person property the app described, and cuts one outside its spec", () => {
    const { client } = startedAnalytics();

    client.capture("post_deleted", { is_premium: true, mode: "Mama" });

    expect(sentProperties(client)).toEqual([{ ...STAMP, is_premium: true }]);
  });
});

describe("the environment", () => {
  it("is stamped on every event, a lifecycle event included", () => {
    const { client, track } = startedAnalytics();

    track("post_deleted");
    client.capture("Application Installed");

    expect(sentProperties(client)).toEqual([
      { ...SDK_STAMP, environment: "preview" },
      { ...SDK_STAMP, environment: "preview" },
    ]);
  });

  it("is the app's, not one an event carries", () => {
    const { client } = startedAnalytics();

    client.capture("post_deleted", { environment: "production" });

    expect(sentProperties(client)).toEqual([{ ...SDK_STAMP, environment: "preview" }]);
  });
});

describe("lifecycle events", () => {
  it("cuts the deep link off Application Opened", () => {
    const { client } = startedAnalytics();

    client.capture("Application Opened", { url: "my-app://post/12?text=Mama" });

    expect(sentProperties(client)).toEqual([{ ...STAMP }]);
  });

  it("keeps the previous version and build on Application Updated", () => {
    const { client } = startedAnalytics();

    client.capture("Application Updated", {
      previous_version: "2.0.2",
      previous_build: "41",
      extra: "x",
    });

    expect(sentProperties(client)).toEqual([
      { ...STAMP, previous_version: "2.0.2", previous_build: "41" },
    ]);
  });

  for (const event of [
    "Application Installed",
    "Application Became Active",
    "Application Backgrounded",
  ]) {
    it(`keeps ${event} with the SDK's props alone`, () => {
      const { client } = startedAnalytics();

      client.capture(event, { url: "x" });

      expect(sentProperties(client)).toEqual([{ ...STAMP }]);
    });
  }
});
