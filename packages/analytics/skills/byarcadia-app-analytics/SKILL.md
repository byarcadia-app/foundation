---
name: byarcadia-app-analytics
description: Set up, use and upgrade @byarcadia-app/analytics, typed PostHog analytics for a byArcadia Expo Router app. The app builds its PostHog client in createClient, declares each event and its props in one registry, and stores the analytics switch; createAnalytics returns a typed track, describePerson, screen tracking and the switch's turns, and its before_send allowlist drops whatever the registry lacks. Use when the app adds analytics, a tracked event or prop, screen tracking or a settings switch for analytics; when an event or prop never reaches PostHog; when it wires another Package's onTrackEvent to analytics; when it tests its registry or the allowlist; or when it bumps @byarcadia-app/analytics to a version with breaking changes.
---

# @byarcadia-app/analytics

This skill ships inside the Package, so it describes the version installed in
`node_modules/@byarcadia-app/analytics`. Its README sections below are copied from that version's
README.

## When to reach for it

- The app sends product analytics to PostHog: the events it declares, each with a fixed set of
  props, and never what a person wrote.
- Its settings carry a switch that turns analytics off, and a client that is never built sends
  nothing.
- It tracks screens by their route template, such as `(app)/post/[id]`, never by a pathname that
  holds an id.

Call `posthog-react-native` directly for an option the Package leaves to the app, such as `host`,
in `createClient`. What the Package turns off, session replay, surveys and remote feature flags,
stays off unless the app sets the option after the spread, and then sends what that feature sends.

## Set it up in an Expo Router app

Take these steps in order; the Setup section below holds the code they put in the app.

The paths below follow the layered `src/` of
[ADR 0012](https://github.com/byarcadia-app/foundation/blob/main/docs/adr/0012-consumer-apps-lay-out-src-in-layers.md).
An app with a layout of its own keeps it: put each file where the app keeps that kind of file, and
never move one the app has.

1. Read the app first:
   - the root layout, `src/app/_layout.tsx` or `app/_layout.tsx`;
   - `package.json`, for `@byarcadia-app/analytics`, `posthog-react-native`, `zod`,
     `@byarcadia-app/storage` and the Expo modules of step 2;
   - each `new PostHog`, `PostHogProvider`, `usePostHog` and `posthog.capture` in the code, and each
     other Package's `onTrackEvent`;
   - the `.env*` files, and `eas.json` when the app builds with EAS.
2. Install with pnpm, as the Install section below shows. PostHog reads the device through optional
   peers. It keeps its queue in a file through `expo-file-system`, and `new PostHog` throws
   `PostHog: No storage available` without it or AsyncStorage. `expo-application`, `expo-device`
   and `expo-localization` fill `$app_version`, the device and `$locale`. Install the ones the app
   lacks, then rebuild the development build:

   ```bash
   pnpm expo install expo-application expo-device expo-file-system expo-localization
   ```

3. Store the switch as an entry of the app's storage, on by default, as the Setup section shows.
4. Create `src/infra/analytics/index.ts` with `createAnalytics`, the registry inline in the call, or
   in a file beside it when the app tests it, as [Testing](#testing) shows. Ask the owner for:
   - the project's API key, and its host: `https://eu.i.posthog.com` or `https://us.i.posthog.com`;
   - the events to send, each with its props, and the person properties.
5. Call `startAnalytics()` at module scope in the root layout, and
   `useScreenTracking(useSegments())` in its component.
6. Mount no `PostHogProvider`; [No PostHogProvider](#no-posthogprovider) says why. A provider the
   app already has stays where it is: name it to the owner, with what it adds there, such as a second
   `$screen` for each screen or a client of its own built from a project token, and remove it only when the owner
   asks.
7. Add the key to `.env.local` as `EXPO_PUBLIC_POSTHOG_API_KEY=`, and the environment as
   `EXPO_PUBLIC_ENVIRONMENT=`, and the empty variables to `.env.example` when the app has one. An
   EAS build reads them from the EAS environment its build profile names in `eas.json`.
8. Track the events of every other Package, as
   [Events from another Package](#events-from-another-package) shows.
9. Point the settings switch at `turnAnalyticsOff` and `turnAnalyticsOn`, and a data wipe at
   `resetAnalytics`, as [The switch](#the-switch) says.
10. Run the app's type check, then the app: in development each `track` logs `[analytics] <event>`
    with its props. PostHog's activity view shows what passed the allowlist.

<!-- README.md#install -->

## Install

```bash
pnpm add @byarcadia-app/analytics posthog-react-native zod
```

<!-- /README.md#install -->

<!-- README.md#peers -->

## Peers

| peer dependency        | version |
| ---------------------- | ------- |
| `posthog-react-native` | ^4.78.0 |
| `react`                | ^19.0.0 |
| `zod`                  | ^4.0.0  |

<!-- /README.md#peers -->

<!-- README.md#setup -->

## Setup

The app installs PostHog and zod, stores its analytics switch, and creates its client in a
function it passes to the Package. The Package calls that function only while the switch is on: a
client that is never built sends nothing, where `optOut()` alone still fetches remote config with
the IP.

The switch is an entry of the app's storage, on by default. With `@byarcadia-app/storage`:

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

<!-- /README.md#setup -->

<!-- README.md#createanalytics -->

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

<!-- /README.md#createanalytics -->

## The registry decides what leaves the device

The registry is the one list of what the app sends. `track` accepts only its events, and the
allowlist, the client's `before_send`, drops every other event the client captures. So no event
reaches PostHog that a review of the registry has not seen:

- An event the app captures with the client itself, `posthog.capture("x")`, is dropped unless the
  registry declares `x`. So is each of PostHog's own events outside [The allowlist](#the-allowlist),
  such as `$identify` or `$autocapture`.
- A prop the registry does not declare for that event, or for the person, is cut, and so is a value
  its spec rejects: `1.5` for an `integer`, a string outside a `oneOf`. The event still goes.
- A dropped event and a cut prop raise nothing, and the development log prints before the
  allowlist runs. An event or a prop missing from PostHog points at the registry first.

To add an event, declare it with its props in the registry, then call `track`; TypeScript refuses a
`track` call before the registry has it.

### Events from another Package

A Package never imports this one: it hands each event to an `onTrackEvent` callback, typed by its
own event map. Its events reach PostHog only through `track`, so the registry declares each one with
its props, or the allowlist drops it.

- `track` takes one event name at a time. A handler that receives any of the Package's events
  switches on the name, with one `case` per event, so TypeScript narrows its params.
- Every prop the registry declares is on every call, and is one of the three kinds: a `oneOf` takes
  only its listed values. A Package's params fit when the registry lists every value they take.

`@byarcadia-app/payments` types its events to fit. The app names the sources it gives `useRestore`
as a union, `RestoreSource`, and its registry declares:

| props of                             | declared as                                                                       |
| ------------------------------------ | --------------------------------------------------------------------------------- |
| `paywall_subscription_type_changed`  | `type`: `oneOf` `"monthly"`, `"annual"`                                           |
| the four `paywall_purchase_*` events | `type`: `oneOf` `"monthly"`, `"annual"`, `"rescue"`; `is_rescue_offer`: `boolean` |
| the three `paywall_*_pressed` events | `is_rescue_offer`: `boolean`                                                      |
| the three restore events             | `source`: `oneOf` `"paywall"`, `"rescue_paywall"` and each of `RestoreSource`     |

Each event then reaches `track` as it arrives:

```ts
type RestoreSource = "settings";

export function trackPayments(...[name, params]: PaymentsEvent<RestoreSource>): void {
  switch (name) {
    case "paywall_purchase_package":
      track(name, params);
      break;
    case "restore_purchases":
      track(name, params);
      break;
    // one case for each other event of PaymentsEventMap
  }
}
```

`PaymentsEvent` comes from `@byarcadia-app/payments`. The provider takes
`callbacks={{ onTrackEvent: trackPayments }}`, and each `useRestore<RestoreSource>` call names a
source of the same union.

<!-- README.md#tracking -->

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

<!-- /README.md#tracking -->

<!-- README.md#the-switch -->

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

<!-- /README.md#the-switch -->

<!-- README.md#testing -->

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

<!-- /README.md#testing -->

## Turn errors into messages

Tracking never fails where the person sees it, as [Tracking](#tracking) says. What remains:

- `createAnalytics` throws on a registry it refuses, as [createAnalytics](#createanalytics) lists.
  It runs at module scope, so the app fails at its first launch in development. Fix the registry;
  there is nothing to report.
- `turnAnalyticsOff` rejects when the flush fails, offline for one. The switch is off by then and
  the client opted out, so the person needs no message: drop the rejection, as the Setup's
  `AnalyticsSwitch` does.
- `turnAnalyticsOn` rejects when a function the app passed throws, `createClient` or `storage.write`
  among them, or the SDK's `optIn` rejects. The `AnalyticsSwitch` drops this one too. An app with
  `@byarcadia-app/error-reporting` reports it instead, as
  `turnAnalyticsOn().catch(reportRejection("analytics.turn-on"))`, under an operation of its own
  `Operation` union.
- `resetAnalytics` goes on when its flush fails, offline for one, so a data wipe still gives the
  install a new id. The wipe awaits it, and reports a rejection as above.

## Migrate between versions

The changelog is the migration guide, and it ships in the Package:
`node_modules/@byarcadia-app/analytics/CHANGELOG.md`.

1. Note the version the app has, from its `package.json` and lockfile.
2. Install the target version: `pnpm add @byarcadia-app/analytics@<version>`. While the Package is
   0.x, each minor may break, and a caret range stays within one minor.
3. Read every changelog entry above the version the app had. Each one that opens with
   **Breaking:** shows its change as a diff, before and after: apply each one to the app.
4. An export marked `@deprecated` names its replacement in its doc comment, and goes away in a
   later minor. Replace each use; `typescript/no-deprecated` in the app's lint lists them.
5. A change to what the allowlist keeps, such as an SDK prop it names, changes what PostHog
   receives: check the insights and dashboards that read it.
6. Run the app's type check and tests, then the app.
