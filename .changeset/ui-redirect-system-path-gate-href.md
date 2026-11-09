---
"@byarcadia-app/ui": minor
---

**Breaking:** `createRedirectSystemPath` takes `gateHref`, the route that renders `FirstRunGate`, in place of `homeHref`. `FirstRunGate` keeps `homeHref`, the screen after the first run.

```diff
  export const redirectSystemPath = createRedirectSystemPath({
    isComplete: () => store.getBoolean("onboardingComplete") ?? false,
-   homeHref: "/",
+   gateHref: "/",
  });
```
