# A first-run factory in `ui`

`ui` keeps its first-run gate and its deep-link guard as two exports: `FirstRunGate`, the index route that replaces to the first run or home, and `createRedirectSystemPath`, the guard `+native-intent.tsx` calls for every URL from outside the app. A `createFirstRun(...)` factory that returns both from one config is out of scope.

## Why this is out of scope

The factory would share one config between two exports that share two values: the app's read of its first-run flag and the gate's route. That is the whole duplication, and a Consumer App writes it once, at its root:

```tsx
const isOnboarded = () => storage.read(ONBOARDED_KEY) === true;

// +native-intent.tsx
export const redirectSystemPath = createRedirectSystemPath({
  isComplete: isOnboarded,
  gateHref: "/",
});

// app/index.tsx
<FirstRunGate isComplete={isOnboarded} firstRunHref="/onboarding" homeHref="/(tabs)" />;
```

The review that suggested the factory named a second gain: a Node test of the guard, as the Source App runs with `scripts/check-native-intent.mjs`. The factory does not bring it. The guard sits behind the single entry of `ui`, whose modules import heroui-native, uniwind and reanimated, so a script under Node cannot import it with or without a factory. Only a separate entry for the guard would, and ADR 0011 rejects an entry per component.

The guard itself is a few lines that read the flag and an `initial` boolean. The tests of `ui` drive it through its public export, so the Package keeps its own check of it.

## What would reopen it

A Consumer App that needs to test its guard under Node, outside the Package's tests, or a second value the gate and the guard must agree on. Either one weighs the factory, or an entry for the guard, against ADR 0011 again.

## Prior requests

- #299: "Deepen ui first run: one factory for the guard and the gate"
