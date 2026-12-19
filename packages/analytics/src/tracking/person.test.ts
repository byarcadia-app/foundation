import { describe, expect, expectTypeOf, it } from "vite-plus/test";

import { createAppAnalytics, STAMP, startedAnalytics } from "#test/app-analytics.ts";

describe("describePerson", () => {
  it("sets the properties on the person's profile", () => {
    const { client, describePerson } = startedAnalytics();

    describePerson({ is_premium: true, mode: "guided" });

    expect(client.sent).toEqual([
      {
        event: "$set",
        properties: { ...STAMP, is_premium: true, mode: "guided" },
        $set: { is_premium: true, mode: "guided" },
      },
    ]);
  });

  it("leaves `$set` and `$set_once` off an event that sets no profile", () => {
    const { client, track } = startedAnalytics();

    track("post_deleted");

    expect(client.sent.at(-1)).not.toHaveProperty("$set");
    expect(client.sent.at(-1)).not.toHaveProperty("$set_once");
  });

  it("stamps the properties on every later event", () => {
    const { client, describePerson, track } = startedAnalytics();
    describePerson({ is_premium: false });

    track("post_deleted");

    expect(client.sent.at(-1)).toEqual({
      event: "post_deleted",
      properties: { ...STAMP, is_premium: false },
    });
  });

  it("describes nothing, and throws nothing, before the client is built", () => {
    const { describePerson } = createAppAnalytics({ isEnabled: false });

    expect(() => {
      describePerson({ is_premium: true });
    }).not.toThrow();
  });

  it("takes only the person properties the app declared, by their specs", () => {
    const { describePerson } = createAppAnalytics();

    expectTypeOf(describePerson).toBeCallableWith({ mode: "free" });
    // @ts-expect-error: "Mama" is not one of the mode's values.
    expectTypeOf(describePerson).toBeCallableWith({ mode: "Mama" });
    // @ts-expect-error: no person property is named "email".
    expectTypeOf(describePerson).toBeCallableWith({ email: "a@b.pl" });
  });
});

describe("a person update in the allowlist", () => {
  it("carries the declared person properties and nothing else", () => {
    const { client } = startedAnalytics();

    client.setPersonProperties(
      { is_premium: "true", mode: "guided", email: "a@b.pl", environment: "production" },
      { $initial_geoip_city_name: "Kraków" },
    );

    expect(client.sent).toEqual([{ event: "$set", properties: STAMP, $set: { mode: "guided" } }]);
  });
});
