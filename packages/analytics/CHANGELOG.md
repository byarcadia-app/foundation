# @byarcadia-app/analytics

## 0.1.0

### Minor Changes

- a56cc8b: First release. `createAnalytics(config)` takes the app's event registry, its person properties,
  its environment, its analytics switch and a function that creates its PostHog client. It returns a
  typed `track`, `describePerson`, `useScreenTracking`, `startAnalytics`, `turnAnalyticsOff`,
  `turnAnalyticsOn` and `resetAnalytics`. The client is built only while the switch is on, and its
  `before_send` drops every event and prop the registry does not declare.
