import { describe, expect, expectTypeOf, it, vi } from "vite-plus/test";

import { createAppAnalytics } from "#test/app-analytics.ts";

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
});
