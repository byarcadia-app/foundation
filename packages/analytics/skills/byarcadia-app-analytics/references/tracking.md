# Tracking events and screens

Part of the `byarcadia-app-analytics` skill. Read it to track an event or a screen, describe the person, or track another Package's events.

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
- A screen's name is its segments joined, groups kept: `(app)/post/[id]`, never the pathname. Pass
  `useSegments()` from `expo-router`; a segment that is not a template sends nothing.

### The allowlist

`before_send` changes each event before it leaves the device:

- It drops any event other than the registry's, `analytics_opted_out`, PostHog's four lifecycle
  events, `$screen` and `$set`.
- It cuts each prop to what the registry declares for that event or the person, with a value its
  spec accepts, plus the props the SDK stamps itself, such as `$lib`, `$app_version` and `$locale`.
  A prop a later SDK adds is cut until the Package names it.
- `Application Updated` keeps `previous_version` and `previous_build`. `Application Opened` keeps
  `from_background`, `false` at a launch and `true` on a return from the background, and loses its
  `url`, the deep link. `Application Installed` and `Application Backgrounded` keep no prop of their
  own.
- Of the `options` a call on the client passes, it keeps `process_person_profile` alone.
- `$screen_name` stays only as a route template.
- `$geoip_disable`, the SDK's mark that stops the lookup of a place by IP, stays on every event.
- `$set` carries only the declared person properties, and `$set_once` is dropped.
- It stamps `environment` last, so the app's value wins. `register()` would wait for the SDK's
  init, which the install and open events do not.

## Events from another Package

A Package never imports this one: it hands each event to an `onTrackEvent` callback, typed by its
own event map. Its events reach PostHog only through `track`, so the registry declares each one with
its props, or the allowlist drops it.

- `track` takes one event name at a time. A handler that receives any of the Package's events
  switches on the name, with one `case` per event, so TypeScript narrows its params.
- Every prop the registry declares is on every call, and is one of the three kinds: a `oneOf` takes
  only its listed values. A Package's params fit when the registry lists every value they take.

`@byarcadia-app/payments` types its events to fit. The Events section of the
`byarcadia-app-payments` skill's `references/events.md` lists each event with its params and shows the handler; declare each
param in the registry as the kind that section names, a `oneOf` or a `boolean`. The handler then
passes each event to `track` as it arrives:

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
`callbacks={{ onTrackEvent: trackPayments }}`, and each `usePurchaseFlow<RestoreSource>` call names
a source of the same union.
