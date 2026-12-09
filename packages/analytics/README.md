# @byarcadia-app/analytics

[PostHog](https://posthog.com/) analytics for Expo apps that sends what the app's registry names,
never what a person wrote. The app declares its events once, with the props each carries, and
`createAnalytics` turns the registry into a typed `track` and a `before_send` allowlist that drops
everything else.

## Install

```bash
pnpm add @byarcadia-app/analytics posthog-react-native zod
```

## Peers

| peer dependency        | version |
| ---------------------- | ------- |
| `posthog-react-native` | ^4.78.0 |
| `react`                | ^19.0.0 |
| `zod`                  | ^4.0.0  |

## Setup

The app installs PostHog and zod, stores its analytics switch, and creates its client in a
function it passes to the Package. The Package calls that function only while the switch is on: a
client that is never built sends nothing, where `optOut()` alone still fetches remote config with
the IP.

The switch is an entry of the app's one storage registry, on by default. With `@byarcadia-app/storage`:

```ts
// src/infra/storage/index.ts
export const { getStored, setStored, useStored } = createStorage(mmkv, {
  analyticsEnabled: { key: "@my-app/analytics-enabled", schema: z.boolean(), default: true },
});
```

```ts
// src/infra/analytics/index.ts
import { createAnalytics } from "@byarcadia-app/analytics";
import PostHog from "posthog-react-native";

import { getStored, setStored } from "@/infra/storage";

const apiKey = process.env.EXPO_PUBLIC_POSTHOG_API_KEY;

export const {
  startAnalytics,
  track,
  describePerson,
  useScreenTracking,
  turnAnalyticsOff,
  turnAnalyticsOn,
  resetAnalytics,
} = createAnalytics({
  events: {
    post_saved: {
      is_first: { kind: "boolean" },
      surface: { kind: "oneOf", values: ["onboarding", "composer"] },
      area_count: { kind: "integer" },
    },
    post_deleted: {},
  },
  personProperties: {
    is_premium: { kind: "boolean" },
  },
  environment: process.env.EXPO_PUBLIC_ENVIRONMENT ?? "unknown",
  storage: {
    read: () => getStored("analyticsEnabled"),
    write: (isEnabled) => {
      setStored("analyticsEnabled", isEnabled);
    },
  },
  createClient: (options) =>
    apiKey ? new PostHog(apiKey, { ...options, host: "https://eu.i.posthog.com" }) : null,
});
```

The settings switch reads the same entry through the app's own hook, so it moves when
`turnAnalyticsOff` or `turnAnalyticsOn` writes it:

```tsx
export function AnalyticsSwitch() {
  const [isEnabled] = useStored("analyticsEnabled");
  const toggle = () => {
    void (isEnabled ? turnAnalyticsOff() : turnAnalyticsOn()).catch(() => undefined);
  };

  return <Switch value={isEnabled} onValueChange={toggle} />;
}
```

Start it once, at module scope in the root layout, and track screens below it:

```tsx
// src/app/_layout.tsx
import { Stack, useSegments } from "expo-router";

import { startAnalytics, useScreenTracking } from "@/infra/analytics";

startAnalytics();

export default function RootLayout() {
  useScreenTracking(useSegments());

  return <Stack />;
}
```

### No PostHogProvider

The app mounts no `PostHogProvider`. The Package does without it, and what the provider adds stays
out:

- The client captures the lifecycle events itself, as `new PostHog` starts, without a provider.
- `useScreenTracking` sends the screens, named by their route template. The provider tracks
  screens too, on by default, by React Navigation's route name, so a screen can arrive twice.
- `track`, `describePerson` and the switch's turns hold the client themselves, so they work outside
  React too. No component needs `usePostHog`.
- The provider's touch autocapture, off until its `autocapture` prop turns it on, records the
  `children` text and the `accessibilityLabel` of what was touched, which can be what a person
  wrote. The allowlist drops `$autocapture`.
- With the switch off, no client exists to provide. Given a project token instead of a client, the
  provider builds one of its own, whatever the switch says.

## createAnalytics

`createAnalytics(config)` returns an `Analytics`, typed by the registry:

| field              | type                                    |                                                                                 |
| ------------------ | --------------------------------------- | ------------------------------------------------------------------------------- |
| `events`           | `Record<event, Record<prop, PropSpec>>` | every event the app sends and the props each carries                            |
| `personProperties` | `Record<prop, PropSpec>`                | stamped on every later event and set on the profile                             |
| `environment`      | `string`                                | stamped on every event                                                          |
| `storage`          | `{ read, write }`                       | the switch in the app's storage: `read(): boolean`, `write(isEnabled: boolean)` |
| `createClient`     | `(options) => PostHog \| null`          | builds the app's client from the options, `null` if none                        |

A `PropSpec` is one of three kinds, and there is no `string` kind, so free text has no type to
arrive in:

| spec                                    | value                    |
| --------------------------------------- | ------------------------ |
| `{ kind: "oneOf", values: ["a", "b"] }` | one of the listed values |
| `{ kind: "boolean" }`                   | `true` or `false`        |
| `{ kind: "integer" }`                   | a whole number           |

- Declare the registry inline in the call, or as a constant `as const`, so each `oneOf` keeps its
  values as literals.
- A prop name keeps one kind across the events and the person properties: PostHog types a
  property once per project. `createAnalytics` throws on a second kind.
- No prop may be named `environment`: the allowlist stamps it on every event, and
  `createAnalytics` throws on one.
- `analytics_opted_out`, which `turnAnalyticsOff` sends, is the Package's own; the registry needs
  no entry for it.

### The client's options

`createClient` receives `PostHogOptions` with:

| option                      | value         | why                                                |
| --------------------------- | ------------- | -------------------------------------------------- |
| `personProfiles`            | `"always"`    | a profile per install, on the SDK's random id      |
| `captureAppLifecycleEvents` | `true`        | installs, updates and opens, without the deep link |
| `enableSessionReplay`       | `false`       | the screen shows what a person wrote               |
| `disableSurveys`            | `true`        | no survey requests                                 |
| `preloadFeatureFlags`       | `false`       | remote flags send the IP and the install's id      |
| `sendFeatureFlagEvent`      | `false`       | as above                                           |
| `disableRemoteFeatureFlags` | `true`        | as above, and a reset makes no request             |
| `before_send`               | the allowlist | see below                                          |

`host` and every other option are the app's: spread the options into `new PostHog` and add them.
An app that sets its own `before_send` replaces the allowlist.

## Tracking

| function                      | what it does                                                   |
| ----------------------------- | -------------------------------------------------------------- |
| `startAnalytics()`            | builds the client once, while the switch is on                 |
| `track(event, props)`         | sends a registry event with the props it declares, all of them |
| `describePerson(properties)`  | stamps them on every later event and sets them on the profile  |
| `useScreenTracking(segments)` | sends a `$screen` per route, named by its template             |

- `track` takes no props for an event that declares none.
- In development, `__DEV__`, `track` also calls `console.info` with `[analytics] <event>` and the
  props. It still sends.
- Before the client is built, or without one, each call sends nothing and throws nothing.
- A screen's name is its segments joined, groups kept: `(app)/post/[id]`, never the pathname. Pass
  `useSegments()` from `expo-router`; a segment that is not a template sends nothing.

### The allowlist

`before_send` changes each event before it leaves the device:

- It drops any event other than the registry's, `analytics_opted_out`, PostHog's five lifecycle
  events, `$screen` and `$set`.
- It cuts each prop to what the registry declares for that event or the person, with a value its
  spec accepts, plus the props the SDK stamps itself, such as `$lib`, `$app_version` and `$locale`.
  A prop a later SDK adds is cut until the Package names it.
- `Application Updated` keeps `previous_version` and `previous_build`. The other lifecycle events,
  `Application Opened` among them, lose every prop of their own: its `url` is the deep link.
- `$screen_name` stays only as a route template.
- `$set` carries only the declared person properties, and `$set_once` is dropped.
- It stamps `environment` last, so the app's value wins. `register()` would wait for the SDK's
  init, which the install and open events do not.

## The switch

| function             | what it does                                                                      |
| -------------------- | --------------------------------------------------------------------------------- |
| `turnAnalyticsOff()` | writes the switch off, sends and flushes `analytics_opted_out`, then opts out     |
| `turnAnalyticsOn()`  | writes the switch on, builds the client the launch did not, and opts back in      |
| `resetAnalytics()`   | flushes, then gives the install a new id, and opts out again if the switch is off |

- Both turns write the switch before their first `await`, so the settings switch moves at once.
- `turnAnalyticsOff` opts out when the flush fails offline, then rejects with the failure. The
  next launch builds no client.
- `resetAnalytics` keeps the install's build and version, so the lifecycle events do not fire as
  a fresh install. It keeps the described person properties too. A flush that fails offline does
  not hold it back: the queue leaves under the new id.
- A data wipe that clears the app's storage keeps the switch: read it before the wipe and write
  it back after.

## Errors

The Package shows nothing. Tracking never fails where the person sees it.

- `createAnalytics` throws on a registry it refuses: a prop name that takes a second kind, and a prop
  named `environment` (see [createAnalytics](#createanalytics)).
- Before the client is built, or without one, each call sends nothing and throws nothing (see
  [Tracking](#tracking)).
- `turnAnalyticsOff` rejects with the failure of a flush that fails offline, after it has opted out.
  The app reports it (see [The switch](#the-switch)).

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

## Agent skill

The Package ships its Package skill for the Consumer App's coding agent,
`skills/byarcadia-app-analytics/`, beside `CHANGELOG.md`. It covers the setup in an Expo Router app,
the registry and the events of other Packages, why the allowlist drops an event the registry lacks,
the switch's errors, and the migration between versions, for the version installed. Link it into the
app's `.agents/skills/` and `.claude/skills/` once:

```bash
pnpm dlx skills@1.10.0 sync -a claude-code -y
```

The link points into `node_modules`, so each later install of the Package brings its own skill.

## Source

The code comes from Grateful Me at
[`7093192f`](https://github.com/byarcadia-app/grateful-me-app-v2/commit/7093192f12926283e78363b0402012cf8720e13a):
`src/modules/analytics/events.ts`, `utils/before-send.ts`, `track.ts`, `opt-out.ts`, `person.ts`,
`hooks/use-screen-tracking.ts` and the client options in `client.ts`. Grateful Me keeps its own
copy.

## License

MIT
