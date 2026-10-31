---
status: accepted
---

# The Consumer App owns every vendor SDK

A Consumer App lists each vendor SDK a Package builds on, such as `@sentry/react-native`, `react-native-purchases`, `posthog-react-native` or `i18next`, in its own dependencies, and initializes it once, at its root. The Package declares the SDK as a peer and takes options, the configured client, or a function in which the app creates its client. A Package that calls one function of an SDK takes that function from the app instead, and the SDK is not its peer. A Package may export a function that builds the init options, such as `createSentryOptions`, but its own code never calls init.

Each vendor documents one init at the app's root: Sentry tells libraries not to call `Sentry.init()` because it pollutes global state, RevenueCat configures one shared instance once, and i18next says not to call `init` more than once. Under pnpm's isolated layout an app reaches only the packages it declares, and the app imports Sentry in its Metro config and root layout in any case. One rule across the family means every Consumer App sets up every SDK the same way, and every option of an SDK stays in reach without a Package forwarding it.

## Considered options

- **The Package initializes its SDK.** PostHog's recommended setup passes `apiKey` to its provider, and RevenueCat's sample configures inside a component effect. Each Package would hide one setup step, but each in its own way, and only the options it forwards would be reachable.

## Consequences

- For `payments` the app configures RevenueCat before it renders `PaymentsProvider`; the provider waits for `Purchases.isConfigured()` and takes no `apiKey` or `logLevel`. That is a breaking change for its consumers.
- `analytics` takes a function in which the app creates its PostHog client from the options the Package builds, and calls it only while the app's analytics switch is on: a client never built sends nothing, where `optOut()` alone still fetches remote config. `i18n` builds the options for the app's own `init` and installs the plural rules before it. It takes `getLocales` from the app's `expo-localization`, whose own peer is all of `expo`.
- Tracking and errors reach the app through typed callbacks: `onTrackEvent`, typed by each Package's `<Name>EventMap`, and `onError`. A Package never imports `analytics` or `error-reporting`, so an app without PostHog or Sentry still installs it.
- Each Package's README opens its setup with the app installing and initializing the SDK.
