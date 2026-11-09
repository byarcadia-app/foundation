---
"@byarcadia-app/error-reporting": minor
---

Add `createErrorBoundary({ reporter, renderError, onReported })`, the root layout's `ErrorBoundary`. It reports the render error once under the operation `render`, draws the app's `renderError({ error, retry })` and reports a rejected `retry`. `onReported` runs after the report: the app hides its splash screen there. The Package draws no UI of its own. `ErrorBoundaryProps`, `ErrorBoundaryConfig` and `RenderErrorProps` type it.

The Package now imports `react`, so `react` `^19.0.0` is a peer dependency.

```tsx
// app/_layout.tsx
export const ErrorBoundary = createErrorBoundary({
  reporter: { captureException, reportRejection },
  renderError: ({ error, retry }) => <CrashScreen error={error} onRetry={retry} />,
  onReported: () => {
    void SplashScreen.hideAsync();
  },
});
```
