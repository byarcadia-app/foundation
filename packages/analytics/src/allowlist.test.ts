import { describe, expect, it } from "vite-plus/test";

import { createAppAnalytics } from "#test/app-analytics.ts";
import { SDK_STAMP } from "#test/fake-posthog.ts";

/** The app's started analytics and the client it built, which the SDK captures through too. */
function startedAnalytics() {
  const analytics = createAppAnalytics();
  analytics.startAnalytics();
  return { ...analytics, client: analytics.client() };
}

describe("a registry event", () => {
  it("keeps the SDK's own props and cuts a prop the event does not declare", () => {
    const { client } = startedAnalytics();

    client.capture("post_deleted", { note: "Mama zadzwoniła", $geoip_city_name: "Kraków" });

    expect(client.sent).toEqual([{ event: "post_deleted", properties: { ...SDK_STAMP } }]);
  });
});
