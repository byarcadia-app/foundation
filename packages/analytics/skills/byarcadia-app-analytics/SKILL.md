---
name: byarcadia-app-analytics
description: "@byarcadia-app/analytics: typed PostHog analytics, where one registry declares each event and its props and an allowlist drops everything else. Use when the app adds analytics, a tracked event or prop, screen tracking or a settings switch for analytics; when an event or prop never reaches PostHog; when it wires another Package's onTrackEvent to analytics; when it tests its registry or the allowlist; or when it bumps @byarcadia-app/analytics to a version with breaking changes."
---

# @byarcadia-app/analytics

This skill ships inside the Package, so it describes the version installed in
`node_modules/@byarcadia-app/analytics`. Its Install, Peers, Setup and Errors sections are copied
from that version's README.

## When to reach for it

- The app sends product analytics to PostHog: the events it declares, each with a fixed set of
  props, and never what a person wrote.
- Its settings carry a switch that turns analytics off, and a client that is never built sends
  nothing.
- It tracks screens by their route template, such as `(app)/post/[id]`, never by a pathname that
  holds an id.

Call `posthog-react-native` directly for an option the Package leaves to the app, such as `host`,
in `createClient`. What the Package turns off, session replay, surveys, remote feature flags and
the lookup of a place by IP, stays off unless the app sets the option after the spread, and then
sends or stores what that feature does.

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

   The SDK's migration guide asks every app for `@posthog/react-native-plugin`, but events leave
   without it: add it only for session replay, native crash reports, push or gzip.

3. Store the switch as an entry of the app's storage, on by default, as the Setup section shows.
4. Create `src/infra/analytics/index.ts` with `createAnalytics`, the registry inline in the call, or
   in a file beside it when the app tests it, as `references/testing.md` shows. Ask the owner for:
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
   `references/tracking.md` shows.
9. Point the settings switch at `turnAnalyticsOff` and `turnAnalyticsOn`, and a data wipe at
   `resetAnalytics`, as `references/switch.md` says. Then tell people: the line in the introduction, on
   the first page unless the app picks a later one, the line under the switch and the privacy
   policy, as `references/notice.md` says.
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
| `posthog-react-native` | ^5.0.0  |
| `react`                | ^19.0.0 |
| `zod`                  | ^4.0.0  |

<!-- /README.md#peers -->

<!-- README.md#setup -->

## Setup

The app installs PostHog and zod, stores its analytics switch, and creates its client in a
function it passes to the Package. The Package calls that function only while the switch is on: a
client that is never built sends nothing, where `optOut()` alone still fetches remote config with
the IP.

The switch is an entry of the app's one storage registry, on by default, and the app says so on the first
page of its introduction, or on a later one it picks, as `references/notice.md` shows. With
`@byarcadia-app/storage`:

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

import { env } from "@/config";
import { getStored, setStored } from "@/infra/storage";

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
  environment: env.environment ?? "unknown",
  storage: {
    read: () => getStored("analyticsEnabled"),
    write: (isEnabled) => {
      setStored("analyticsEnabled", isEnabled);
    },
  },
  createClient: (options) =>
    env.posthogApiKey
      ? new PostHog(env.posthogApiKey, { ...options, host: "https://eu.i.posthog.com" })
      : null,
});
```

`env` is the app's own: `src/config/env.ts` alone reads `process.env`, here
`EXPO_PUBLIC_POSTHOG_API_KEY` and `EXPO_PUBLIC_ENVIRONMENT`.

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

### No lookup by IP

Every event carries `$geoip_disable`, so PostHog stores no city, region, country, postal code or
coordinates worked out from the IP. An app that wants them sets `disableGeoip: false` after the spread, and changes its
texts as `references/notice.md` says:

```ts
new PostHog(apiKey, { ...options, disableGeoip: false, host: "https://eu.i.posthog.com" });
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

## Topic files

- [`references/registry.md`](references/registry.md): open it when the app declares an event, a prop or a person property, changes the client's options, or misses one in PostHog.
- [`references/tracking.md`](references/tracking.md): open it when the app tracks an event or a screen, describes the person, or wires another Package's `onTrackEvent`.
- [`references/notice.md`](references/notice.md): open it when the app tells people that it counts usage, in its introduction, in Settings or in its privacy policy, or when its owner wants to ask first.
- [`references/switch.md`](references/switch.md): open it when the app adds the settings switch, or wipes its data.
- [`references/testing.md`](references/testing.md): open it when the app tests its registry or the allowlist.

<!-- README.md#errors -->

## Errors

The Package shows nothing. Tracking never fails where the person sees it.

- `createAnalytics` throws on a registry it refuses: a prop name that takes a second kind, a prop
  named `environment`, and one that starts with `$`. It runs at module scope, so the app fails at its
  first launch in development. Fix the registry; there is nothing to report.
- Before the client is built, or without one, each call sends nothing and throws nothing.
- `turnAnalyticsOff` resolves offline too: it opts out and drops what the flush could not deliver. It
  rejects when `storage.write` throws, before it opts out, or when the SDK fails to flush, after it
  has opted out. The person needs no message: drop the rejection, as the Setup's `AnalyticsSwitch`
  does.
- `turnAnalyticsOn` rejects when a function the app passed throws, `createClient` or `storage.write`
  among them, or the SDK's `optIn` rejects. The `AnalyticsSwitch` drops this one too. An app with
  `@byarcadia-app/error-reporting` reports it instead, as
  `turnAnalyticsOn().catch(reportRejection("analytics.turn-on"))`, under an operation of its own
  `Operation` union.
- `resetAnalytics` goes on when its flush delivers nothing, offline for one, so a data wipe still
  gives the install a new id. The wipe awaits it, and reports a rejection as above.

<!-- /README.md#errors -->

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

The README holds no export docs: what a link or a note places there, under an export's name, is in
the Topic file above that covers it.
