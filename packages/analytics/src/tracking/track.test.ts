import { describe, expect, expectTypeOf, it, vi } from "vite-plus/test";

import { createAnalytics } from "#src/index.ts";
import type { EventRegistry, PropRegistry } from "#src/index.ts";
import { createAppAnalytics } from "#test/app-analytics.ts";

/** Analytics over a registry alone, with the switch off and no client. */
function analyticsOver(events: EventRegistry, personProperties: PropRegistry) {
  return createAnalytics({
    events,
    personProperties,
    environment: "preview",
    storage: { read: () => false, write: () => undefined },
    createClient: () => null,
  });
}

describe("track", () => {
  it("sends a registry event with the props it declares", () => {
    const { startAnalytics, track, client } = createAppAnalytics();
    startAnalytics();

    track("post_saved", { is_first: true, surface: "composer", area_count: 2 });

    expect(client().sent).toEqual([
      {
        event: "post_saved",
        properties: expect.objectContaining({ is_first: true, surface: "composer", area_count: 2 }),
      },
    ]);
  });

  it("logs each event in a development build, and still sends it", () => {
    vi.stubGlobal("__DEV__", true);
    const info = vi.spyOn(console, "info").mockReturnValue(undefined);
    const { startAnalytics, track, client } = createAppAnalytics();
    startAnalytics();

    track("post_deleted");

    expect(info).toHaveBeenCalledExactlyOnceWith("[analytics] post_deleted", {});
    expect(client().sent.map(({ event }) => event)).toEqual(["post_deleted"]);
  });

  it("logs nothing in a release build", () => {
    const info = vi.spyOn(console, "info").mockReturnValue(undefined);
    const { startAnalytics, track } = createAppAnalytics();
    startAnalytics();

    track("post_deleted");

    expect(info).not.toHaveBeenCalled();
  });
});

describe("the registry", () => {
  it("types each event's props by its specs", () => {
    const { track } = createAppAnalytics();

    expectTypeOf(track<"post_saved">).parameters.toEqualTypeOf<
      [
        event: "post_saved",
        props: {
          readonly is_first: boolean;
          readonly surface: "onboarding" | "composer";
          readonly area_count: number;
        },
      ]
    >();
    expectTypeOf(track<"post_deleted">).parameters.toEqualTypeOf<[event: "post_deleted"]>();
    // @ts-expect-error: no event is named "post_published".
    expectTypeOf(track).toBeCallableWith("post_published");
    // @ts-expect-error: "widget" is not one of the surface's values.
    expectTypeOf(track).toBeCallableWith("post_saved", {
      is_first: true,
      surface: "widget",
      area_count: 1,
    });
    // @ts-expect-error: a declared prop may not be left out.
    expectTypeOf(track).toBeCallableWith("post_saved", { is_first: true, surface: "composer" });
  });

  // PostHog types a property once per project, so a second kind would break its breakdowns.
  it("refuses a prop name with a second kind in another event", () => {
    expect(() =>
      analyticsOver(
        {
          post_saved: { count: { kind: "integer" } },
          journal_exported: { count: { kind: "boolean" } },
        },
        {},
      ),
    ).toThrow('"count" is integer in post_saved and boolean in journal_exported');
  });

  it("refuses a person property with a second kind in an event", () => {
    expect(() =>
      analyticsOver(
        { guidance_changed: { mode: { kind: "boolean" } } },
        { mode: { kind: "oneOf", values: ["guided", "free"] } },
      ),
    ).toThrow('"mode" is boolean in guidance_changed and oneOf in the person properties');
  });

  it("refuses a prop named environment, which the stamp would overwrite", () => {
    expect(() =>
      analyticsOver({ post_saved: { environment: { kind: "oneOf", values: ["staging"] } } }, {}),
    ).toThrow('"environment" is stamped on every event; the registry may not declare it');
    expect(() => analyticsOver({}, { environment: { kind: "boolean" } })).toThrow(
      '"environment" is stamped on every event',
    );
  });

  it("refuses a prop named with PostHog's `$`, which would replace the SDK's own", () => {
    expect(() => analyticsOver({}, { $app_version: { kind: "oneOf", values: ["beta"] } })).toThrow(
      'PostHog keeps for its own: "$app_version" in the person properties',
    );
    expect(() => analyticsOver({ post_saved: { $session_id: { kind: "integer" } } }, {})).toThrow(
      '"$session_id" in post_saved',
    );
  });

  it("takes one prop name in several events with one kind", () => {
    expect(() =>
      analyticsOver(
        {
          paywall_viewed: { source: { kind: "oneOf", values: ["onboarding", "settings"] } },
          paywall_dismissed: { source: { kind: "oneOf", values: ["onboarding"] } },
        },
        {},
      ),
    ).not.toThrow();
  });
});
