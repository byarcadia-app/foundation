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
| `posthog-react-native` | ^5.0.0  |
| `react`                | ^19.0.0 |
| `zod`                  | ^4.0.0  |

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

## Exports

<!-- oxfmt-ignore -->
| export | what it does | docs |
| --- | --- | --- |
| `createAnalytics` | Turns the registry into a typed `track`, screen tracking and the switch. | [registry] [tracking] [switch] |

[registry]: skills/byarcadia-app-analytics/references/registry.md
[tracking]: skills/byarcadia-app-analytics/references/tracking.md
[switch]: skills/byarcadia-app-analytics/references/switch.md
[testing]: skills/byarcadia-app-analytics/references/testing.md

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

## Testing

The Package ships no `./testing` entry: it takes the PostHog client from a function the app passes,
so a Node test passes a fake client. [Testing][testing] shows how to test the registry and the allowlist.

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
`7093192f`:
`src/modules/analytics/events.ts`, `utils/before-send.ts`, `track.ts`, `opt-out.ts`, `person.ts`,
`hooks/use-screen-tracking.ts` and the client options in `client.ts`. Grateful Me keeps its own
copy.

## License

MIT
