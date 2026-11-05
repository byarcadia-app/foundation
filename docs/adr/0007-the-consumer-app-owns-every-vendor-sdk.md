---
status: accepted
---

# The Consumer App owns every vendor SDK

A Consumer App lists each vendor SDK a Package builds on, such as `@sentry/react-native`, `react-native-purchases`, `posthog-react-native` or `i18next`, in its own dependencies, and initializes it once, at its root. The Package declares the SDK as a peer and takes options, the configured client, or a function in which the app creates its client. It may export a function that builds the init options, such as `createSentryOptions`, but its own code never calls init.

Each vendor documents one init at the app's root: Sentry tells libraries not to call `Sentry.init()` because it pollutes global state, RevenueCat configures one shared instance once, and i18next says not to call `init` more than once. Under pnpm's isolated layout an app reaches only the packages it declares, and the app imports Sentry in its Metro config and root layout in any case. One rule across the family means every Consumer App sets up every SDK the same way, and every option of an SDK stays in reach without a Package forwarding it.

## Considered options

- **The Package initializes its SDK.** PostHog's recommended setup passes `apiKey` to its provider, and RevenueCat's sample configures inside a component effect. Each Package would hide one setup step, but each in its own way, and only the options it forwards would be reachable.

## Consequences

- `payments` declares `react-native-purchases` a peer and calls the instance the app configures. The app configures RevenueCat before it renders `PaymentsProvider`; the provider waits for `Purchases.isConfigured()` and takes no `apiKey` or `logLevel`. That is a breaking change for its consumers.
- `analytics` takes a function in which the app creates its PostHog client from the options the Package builds, and calls it only while the app's analytics switch is on: a client never built sends nothing, where `optOut()` alone still fetches remote config. It declares `posthog-react-native` a peer: it types the client and its options, and resets the client with the SDK's `PostHogPersistedProperty`.
- `i18n` builds the options for the app's own `init` and installs the plural rules before it; the app keeps `react-i18next`. It declares `i18next` a peer for the types of those options. It takes `getLocales` from the app rather than declaring `expo-localization` a peer, because that SDK's own peer is all of `expo`.
- `store-review` takes `isAvailableAsync` and `requestReview` from the app rather than declaring `expo-store-review` a peer, because that SDK's own peer is all of `expo`. It has one event and takes `onAsked` for it, which the app tracks under a name of its own registry.
- `reminders` takes the app's `expo-notifications` module whole rather than declaring it a peer, because that SDK's own peer is all of `expo`, and types only the calls it makes. The app sets the notification handler at its root.
- `haptics` takes the app's `expo-haptics` module whole rather than declaring it a peer, because that SDK's own peer is all of `expo`, and types only the calls it makes. It takes the app's haptics switch as a read of the app's storage, and an optional `onError` for a haptic the SDK rejects.
- `biometrics` declares `expo-local-authentication` a peer and calls `hasHardwareAsync`, `isEnrolledAsync` and `authenticateAsync` itself; the SDK has no init. That SDK's own peer is all of `expo` too, the reason `store-review`, `reminders` and `haptics` take their SDK from the app instead; here the catalog holds `expo` and `expo-local-authentication` on the oldest supported Expo SDK, and the Package's tests and the bundle check install both from it. The app installs it with its config plugin and the Face ID text, and passes the lock switch in as a read of its storage; the Package keeps no key. Its `./testing` entry fakes the three calls.
- `database` takes the connection the app opens with expo-sqlite's `openDatabaseSync` rather than declaring `expo-sqlite` a peer, because that SDK's own peer is all of `expo`. It declares `drizzle-orm` and `@tanstack/react-query` peers and builds the QueryClient options the app's own client takes.
- Tracking and errors reach the app through typed callbacks: `onTrackEvent`, typed by each Package's `<Name>EventMap`, and `onError`. A Package never imports `analytics` or `error-reporting`, so an app without PostHog or Sentry still installs it.
- Each Package's README opens its setup with the app installing and initializing the SDK.
