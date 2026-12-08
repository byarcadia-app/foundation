---
status: accepted
---

# The Consumer App owns every vendor SDK

A Consumer App lists each vendor SDK a Package builds on, such as `@sentry/react-native`, `react-native-purchases`, `posthog-react-native` or `i18next`, in its own dependencies, and initializes it once, at its root. The Package declares the SDK as a peer and takes options, the configured client, or a function in which the app creates its client. It may export a function that builds the init options, such as `createSentryOptions`, but its own code never calls init.

Each vendor documents one init at the app's root: Sentry tells libraries not to call `Sentry.init()` because it pollutes global state, RevenueCat configures one shared instance once, and i18next says not to call `init` more than once. Under pnpm's isolated layout an app reaches only the packages it declares, and the app imports Sentry in its Metro config and root layout in any case. One rule across the family means every Consumer App sets up every SDK the same way, and every option of an SDK stays in reach without a Package forwarding it.

## Considered options

- **The Package initializes its SDK.** PostHog's recommended setup passes `apiKey` to its provider, and RevenueCat's sample configures inside a component effect. Each Package would hide one setup step, but each in its own way, and only the options it forwards would be reachable.

## Consequences

- `payments` declares `react-native-purchases` a peer for its types. The app configures RevenueCat and hands the configured `Purchases` to `PaymentsProvider` as `purchases`; the provider waits for `isConfigured()`.
- `analytics` takes a function in which the app creates its PostHog client from the options the Package builds, and calls it only while the app's analytics switch is on: a client never built sends nothing, where `optOut()` alone still fetches remote config. It declares `posthog-react-native` a peer for its types alone: the client, its options and the keys a reset keeps. It never imports the SDK as a value, which would load React Native, so a Consumer App tests its registry in Node.
- `i18n` builds the options for the app's own `init` and installs the plural rules before it; the app keeps `react-i18next`. It declares `i18next` a peer for the types of those options. It takes `getLocales` from the app rather than declaring `expo-localization` a peer, because that SDK's own peer is all of `expo`.
- `store-review` takes `isAvailableAsync` and `requestReview` from the app rather than declaring `expo-store-review` a peer, because that SDK's own peer is all of `expo`. It has one event and takes `onAsked` for it, which the app tracks under a name of its own registry. It also takes an optional `onError` for an SDK call that rejects and for a throw from the app's `storage.write`.
- `reminders` takes the app's `expo-notifications` module whole rather than declaring it a peer, because that SDK's own peer is all of `expo`, and types only the calls it makes. The app sets the notification handler at its root.
- `ui` takes the app's `expo-haptics` module whole for its haptics rather than declaring it a peer, because that SDK's own peer is all of `expo`, and types only the calls it makes. It takes the app's haptics switch as a read of the app's storage, and an optional `onError` for a haptic the SDK rejects.
- `biometrics` takes the app's `expo-local-authentication` module whole rather than declaring it a peer, because that SDK's own peer is all of `expo`, and types only the calls it makes. It takes the app's lock switch as a read of the app's storage, and an optional `onError` for an SDK call that throws.
- `ui` takes the app's `expo-glass-effect` and `expo-symbols` modules whole, an optional `expo-blur` module whole for `ScrollHeader`, and its expo-router `router`, through `UiProvider` rather than declaring them peers, because each SDK's own peer is all of `expo`, and types only the calls it makes. It declares `heroui-native` a peer: it renders HeroUI's components, which an app cannot hand over as a module (ADR 0011).
- `data-export` takes the app's `expo-file-system` module whole rather than declaring it a peer, because that SDK's own peer is all of `expo`, and types only the calls it makes.
- `database` takes the connection the app opens with expo-sqlite's `openDatabaseSync` rather than declaring `expo-sqlite` a peer, because that SDK's own peer is all of `expo`. It declares `drizzle-orm` and `@tanstack/react-query` peers and builds the QueryClient options the app's own client takes.
- Tracking and errors reach the app through typed callbacks: `onTrackEvent`, typed by each Package's `<Name>EventMap`, and `onError(cause, { operation })`, the shape of `error-reporting`'s `captureException`, so an app passes one straight to the other. A Package never imports `analytics` or `error-reporting`, so an app without PostHog or Sentry still installs it.
- A Package settles its own result before it calls a callback the app passed in, so a throw from the app's code never changes what the Package returns, shows or reports as its own failure. A purchase the store completed still reads as a success when `onCustomerInfoUpdated` throws.
  - A throw from a callback other than `onError` reaches the Package's `onError(cause, { operation })`. The operation is the callback's name without `on`, in lower camel case: `onTrackEvent` reports as `"trackEvent"`. Each call site gets a test with a throwing callback first, and a Package's operation union grows only by the operations of the sites whose test went red.
  - When the app passed no `onError`, a throw from any of its callbacks is rethrown on a later task, as in a Package without `onError`, and never dropped.
  - A throw from `onError` itself, from `captureException`, or from a callback of a Package without `onError`, such as `onReported`, is rethrown on a later task (`setTimeout` with no delay). React Native's global handler, and Sentry with it, receives it as a fatal error, and the Package's own flow carries on. In a release build that handler ends the app once Sentry has sent the event, so each Package's README tells the app to pass `onError` in production.
  - A UI event handler the app renders, such as a button's `onPress`, is outside the rule: React Native calls it, not the Package.
- A vendor SDK's call that fails with nobody awaiting it, such as a permission read on mount, reaches the Package's `onError(cause, { operation })`; without one, the failure is dropped and never rethrown. It is the platform's answer rather than the app's bug, and a rethrow would end the app in a release build. A call the app awaits rejects to the app instead.
- A value a Package keeps in the app's storage, such as a switch or a date, reaches it as one `{ read, write }` pair, which the app backs with `storage` or anything else. A Package never imports `storage`.
- A value a Package only reads, such as the haptics or lock switch, reaches it as one function that reads it, `isEnabled: () => boolean`, which the app backs with `storage` or anything else. The Package writes it nowhere.
- Each Package's README opens its setup with the app installing and initializing the SDK.
