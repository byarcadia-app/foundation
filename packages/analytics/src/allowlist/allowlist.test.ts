import { describe, expect, it } from "vite-plus/test";

import { STAMP, startedAnalytics } from "#test/app-analytics.ts";
import { SDK_STAMP } from "#test/fake-posthog.ts";
import type { FakePostHog } from "#test/fake-posthog.ts";

/** The properties of each event the client would queue. */
const sentProperties = (client: FakePostHog) => client.sent.map(({ properties }) => properties);

describe("events outside the allowlist", () => {
  for (const event of [
    "$exception",
    "$feature_flag_called",
    "$identify",
    // SDK 5 sends `Application Opened` in its place.
    "Application Became Active",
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

describe("the mark that stops a lookup by IP", () => {
  for (const event of [
    "post_deleted",
    "Application Installed",
    "Application Updated",
    "$screen",
    "$set",
  ]) {
    it(`stays on ${event}`, () => {
      const { client } = startedAnalytics();

      client.capture(event, { $geoip_disable: true });

      expect(sentProperties(client)).toEqual([{ ...STAMP, $geoip_disable: true }]);
    });
  }

  it("is cut when it is no boolean", () => {
    const { client } = startedAnalytics();

    client.capture("post_deleted", { $geoip_disable: "Mama" });

    expect(sentProperties(client)).toEqual([{ ...STAMP }]);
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
  it("cuts the deep link off Application Opened, and keeps from_background", () => {
    const { client } = startedAnalytics();

    client.capture("Application Opened", {
      url: "my-app://post/12?text=Mama",
      from_background: false,
    });

    expect(sentProperties(client)).toEqual([{ ...STAMP, from_background: false }]);
  });

  it("cuts a from_background that is no boolean", () => {
    const { client } = startedAnalytics();

    client.capture("Application Opened", { from_background: "Mama" });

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

  for (const event of ["Application Installed", "Application Backgrounded"]) {
    it(`keeps ${event} with the SDK's props alone`, () => {
      const { client } = startedAnalytics();

      client.capture(event, { url: "x" });

      expect(sentProperties(client)).toEqual([{ ...STAMP }]);
    });
  }
});
