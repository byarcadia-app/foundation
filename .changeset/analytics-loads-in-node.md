---
"@byarcadia-app/analytics": patch
---

`createAnalytics` loads and runs in a Node test with no React Native: the Package imports only types from `posthog-react-native`, and `track` works without a `__DEV__` global. The README's Testing section, which the agent skill now carries, shows a registry and the allowlist tested with a fake client. No API changes.
