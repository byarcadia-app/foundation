# @byarcadia-app/analytics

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
