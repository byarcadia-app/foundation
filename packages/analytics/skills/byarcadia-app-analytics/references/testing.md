# Testing

Part of the `byarcadia-app-analytics` skill. Read it to test the app's registry or the allowlist.

## Testing

The Package ships no `./testing` entry: it takes the PostHog client from a function the app passes,
and only types from `posthog-react-native`. So `createAnalytics` loads in a Node test, such as
vitest's, with no React Native and no mock of the SDK. The app's own `src/infra/analytics/index.ts`
does import the SDK, which loads React Native. To test the registry, move it out of that call into a
file beside it:

```ts
// src/infra/analytics/registry.ts
export const events = {
  post_saved: {
    is_first: { kind: "boolean" },
    surface: { kind: "oneOf", values: ["onboarding", "composer"] },
    area_count: { kind: "integer" },
  },
  post_deleted: {},
} as const;

export const personProperties = { is_premium: { kind: "boolean" } } as const;
```

`index.ts` imports both from `./registry` and passes them to `createAnalytics`, and so does the test,
which returns a fake client from `createClient`. A fake that passes each event through
`before_send`, as the SDK does, tests the allowlist too:

```ts
// src/infra/analytics/registry.test.ts
import { createAnalytics } from "@byarcadia-app/analytics";
import { expect, it } from "vitest";

import { events, personProperties } from "./registry";

it("sends a saved post with its props", () => {
  const sent: unknown[] = [];
  const { startAnalytics, track } = createAnalytics({
    events,
    personProperties,
    environment: "test",
    storage: { read: () => true, write: () => undefined },
    createClient: (options) => {
      const [allowlist] = [options.before_send ?? []].flat();
      return {
        capture: (event, properties) => {
          sent.push(allowlist?.({ event, properties: { ...properties } }));
        },
        flush: async () => undefined,
        optIn: async () => undefined,
        optOut: async () => undefined,
        register: async () => undefined,
        reset: () => undefined,
        screen: async () => undefined,
        setPersistedProperty: () => undefined,
        setPersonProperties: () => undefined,
      };
    },
  });
  startAnalytics();

  track("post_saved", { is_first: true, surface: "composer", area_count: 2 });

  expect(sent).toEqual([
    {
      event: "post_saved",
      properties: { is_first: true, surface: "composer", area_count: 2, environment: "test" },
    },
  ]);
});
```

- The allowlist returns `null` for an event it drops.
- `track` sends nothing before `startAnalytics()`, which builds the client only while `storage.read`
  returns `true`.
- Without a `__DEV__` global, as in Node, `track` logs nothing. Where a test sets it to `true`,
  `track` also calls `console.info`.
