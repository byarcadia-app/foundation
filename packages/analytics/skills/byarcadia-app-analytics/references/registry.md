# The registry and the allowlist

Part of the `byarcadia-app-analytics` skill. Read it to declare an event or a prop, or to find why one never reaches PostHog.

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
- No prop name may start with `$`, PostHog's own prefix: the SDK sends a registered `$app_version` in
  place of its own. `createAnalytics` throws on one.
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
| `disableGeoip`              | `true`        | PostHog looks up no place for the IP               |
| `before_send`               | the allowlist | see [The allowlist](tracking.md#the-allowlist)     |

`disableGeoip` covers flag requests too: an app that turns remote flags on sets it to `false` for a
flag that targets a location to match by the IP.

`host` and every other option are the app's: spread the options into `new PostHog` and add them.
An app that sets its own `before_send` replaces the allowlist.

## The registry decides what leaves the device

The registry is the one list of what the app sends. `track` accepts only its events, and the
allowlist, the client's `before_send`, drops every other event the client captures. So no event
reaches PostHog that a review of the registry has not seen:

- An event the app captures with the client itself, `posthog.capture("x")`, is dropped unless the
  registry declares `x`. So is each of PostHog's own events outside [The allowlist](tracking.md#the-allowlist),
  such as `$identify` or `$autocapture`.
- A prop the registry does not declare for that event, or for the person, is cut, and so is a value
  its spec rejects: `1.5` for an `integer`, a string outside a `oneOf`. The event still goes.
- A prop the app gives the client itself, through `posthog.capture` or `posthog.register`, under a
  name the SDK stamps, such as `$app_version`, replaces the SDK's value and is sent. `track` and
  `describePerson` cut it.
- A dropped event and a cut prop raise nothing, and the development log prints before the
  allowlist runs. An event or a prop missing from PostHog points at the registry first.

To add an event, declare it with its props in the registry, then call `track`; TypeScript refuses a
`track` call before the registry has it.
