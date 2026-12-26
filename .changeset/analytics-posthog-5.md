---
"@byarcadia-app/analytics": minor
---

**Breaking:** `posthog-react-native` 5 is the peer, `^5.0.0`, and 4 is dropped. An app that stays on 4 stays on the last `0.2.x`.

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
