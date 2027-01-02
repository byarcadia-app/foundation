# @byarcadia-app/analytics

## 0.4.2

### Patch Changes

- 68c1fb1: The usage notice may stand on any page of the introduction. The first page stays the default. An app
  that picks a later one accepts that a person who skips the introduction before it does not see the
  notice there, and records the choice in an ADR of its own. The `analytics` skill and README,
  `byarcadia-app-app-setup` and `byarcadia-app-copy` say so.

## 0.4.1

### Patch Changes

- b29b22b: The README and the Package skill agree with an app made from the Starter, so a sample pasted into one passes its lint and its folder test. The setup of payments wires RevenueCat in `src/infra/payments/`, the setup of error-reporting starts Sentry in `src/infra/error-reporting/init.ts`, and the samples read keys from `src/config/env.ts`. `@/localization` exports the instance as `i18n`. Deleting all data is one deletion, of `@byarcadia-app/storage`: the wipe of the database is a step of it, and it keeps the analytics switch. The database's error screen shows the app's own words.

  Nothing breaks, and an app changes nothing.

## 0.4.0

### Minor Changes

- 693163b: **Breaking:** PostHog looks up no place for the IP address of an app's events. `createClient`
  receives `disableGeoip: true`, every event carries `$geoip_disable`, and the events and person
  profiles get no city, region, country, postal code or coordinates. An app whose insights read them
  turns the lookup back on after the spread:

  ```diff
  - new PostHog(apiKey, { ...options, host });
  + new PostHog(apiKey, { ...options, disableGeoip: false, host });
  ```

  An app that keeps the default changes its texts where they name a location: drop Coarse Location from
  App Privacy when analytics was the only reason for it, and drop the city or country from the privacy
  policy. Do so once no phone runs a build without the mark, or once the GeoIP transformation is
  disabled in the PostHog project: until then PostHog looks up the events of older builds, and of the
  queue they left behind. Places PostHog has stored stay, so the policy names them while the project
  holds them.

  An app that turns the lookup on declares Coarse Location and says in its policy that PostHog works
  out an approximate place from the IP address. "Discard client IP data" in the project does not stop
  the lookup; `references/notice.md` of the Package skill says what it does. An app that turned remote
  feature flags on loses targeting by the IP's location unless it sets `disableGeoip: false`.

## 0.3.1

### Patch Changes

- 07914c4: The `analytics` skill says how an app tells people that it counts usage: one line on the first screen of the introduction, one beside the switch in Settings, and what its privacy policy names. It also shows how an app asks first instead. `byarcadia-app-app-setup` and `byarcadia-app-copy` point there.

## 0.3.0

### Minor Changes

- 0a491b1: **Breaking:** `posthog-react-native` 5 is the peer, `^5.0.0`, and 4 is dropped. An app that stays on 4 stays on the last `0.2.x`.

  ```diff
  - "posthog-react-native": "4.87.3"
  + "posthog-react-native": "5.5.0"
  ```

  The install keeps its id, its described person and its unsent events. To move an app:

  1. Install both: `pnpm add @byarcadia-app/analytics posthog-react-native@^5`. `@posthog/react-native-plugin` is not needed.
  2. In PostHog, replace `Application Became Active` in insights, cohorts and actions with `Application Opened` where `from_background` is `true`. To count launches only, filter `Application Opened` on `from_background` is not `true`. The allowlist lets `from_background` through.
  3. Rename a prop whose name starts with `$`, in an event or in the person properties: `createAnalytics` throws on one, since SDK 5 would send it in place of its own.
  4. Add the new call to a fake client in the app's tests:

     ```diff
       screen: async () => undefined,
     + setPersistedProperty: () => undefined,
       setPersonProperties: () => undefined,
     ```

  5. Behind a reverse proxy, serve `/i/v1/analytics/events` and pass `Authorization` and the `PostHog-` headers through: SDK 5 no longer sends to `/batch/`.
  6. Follow the SDK's own [migration guide](https://github.com/PostHog/posthog-js/blob/main/packages/react-native/MIGRATION.md) for what the app calls on the client itself.

  `turnAnalyticsOff` stops new events before it flushes, not after. It drops the events it could not deliver, offline for one, and resolves; it no longer rejects then. SDK 5 sends undelivered events again on a timer that an opt-out does not stop.

  The SDK sends every 30 seconds in place of 10. Pass `flushInterval: 10000` after the spread in `createClient` to keep the old pace.

## 0.2.7

### Patch Changes

- 8980a15: Each export is documented in a Topic file of the Package skill, under
  `skills/byarcadia-app-analytics/references/`. The README holds no export docs: it is the entry page, and
  its Exports table links each export to its Topic file.

## 0.2.6

### Patch Changes

- 1e4d86e: The npm page links to the repository's issues, where a bug or a change is reported. The release carries npm provenance: the registry shows the commit and the workflow run it was built from.

## 0.2.5

### Patch Changes

- c0a287c: The Package skill's description leads with its trigger. Its Events section points to the payments Events section in place of a copy of its registry rule, and names `usePurchaseFlow`, the hook payments exports, in place of `useRestore`.

## 0.2.4

### Patch Changes

- 2d9b932: The README's Agent skill section runs `pnpm dlx skills@1.10.0 sync -a claude-code -y`, the current `skills sync`, in place of `skills@1.7.4 experimental_sync`.

## 0.2.3

### Patch Changes

- 62a75e8: `createAnalytics` loads and runs in a Node test with no React Native: the Package imports only types from `posthog-react-native`, and `track` works without a `__DEV__` global. The README's Testing section, which the agent skill now carries, shows a registry and the allowlist tested with a fake client. No API changes.

## 0.2.2

### Patch Changes

- 07dfbde: The README and the agent skill say why the app mounts no `PostHogProvider`, and the skill names a provider the app already has to the owner rather than remove it. No API changes.

## 0.2.1

### Patch Changes

- 2a02e71: The README and the agent skill show their examples in the Layers of a Consumer App's `src/` (ADR 0012): the analytics client lives in `src/infra/analytics/index.ts` and its switch in `src/infra/storage/index.ts`. The skill keeps the layout an app already has and never moves its files. No API changes.

## 0.2.0

### Minor Changes

- 5e402ab: **Breaking:** `createAnalytics` takes the analytics switch as one `storage: { read, write }` pair, in place of `isEnabled` and `setEnabled`. `AnalyticsStorage` types it.

  ```diff
  - isEnabled: () => getStored("analyticsEnabled"),
  - setEnabled: (isEnabled) => setStored("analyticsEnabled", isEnabled),
  + storage: {
  +   read: () => getStored("analyticsEnabled"),
  +   write: (isEnabled) => setStored("analyticsEnabled", isEnabled),
  + },
  ```

### Patch Changes

- cb69286: `createBeforeSend` leaves `$set` and `$set_once` out of an event that carries none, in place of setting them to `undefined`.

## 0.1.2

### Patch Changes

- a025f9b: The skill's "Events from another Package" tracks `@byarcadia-app/payments`' events with no guard:
  the registry declares each one with every prop, and the handler passes each event to `track` as it
  arrives.

## 0.1.1

### Patch Changes

- 064c2e1: The tarball ships an agent skill, `skills/byarcadia-app-analytics/`, and `CHANGELOG.md`. The skill
  tells a Consumer App's coding agent how to set the Package up in an Expo Router app, why the
  allowlist drops an event the registry lacks, how to track another Package's events, which of its
  errors to report, and how to migrate between versions. `pnpm dlx skills@1.7.4 experimental_sync`
  links it into the app's agent skills.

## 0.1.0

### Minor Changes

- a56cc8b: First release. `createAnalytics(config)` takes the app's event registry, its person properties,
  its environment, its analytics switch and a function that creates its PostHog client. It returns a
  typed `track`, `describePerson`, `useScreenTracking`, `startAnalytics`, `turnAnalyticsOff`,
  `turnAnalyticsOn` and `resetAnalytics`. The client is built only while the switch is on, and its
  `before_send` drops every event and prop the registry does not declare.
