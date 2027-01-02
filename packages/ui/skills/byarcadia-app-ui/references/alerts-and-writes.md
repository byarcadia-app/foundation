# Alerts, guarded writes and first run

Part of the `byarcadia-app-ui` skill. Read it to add a native notice or confirm, a write behind a tap that can fail, an undo toast after a removal, or a first-run flow such as onboarding.

## Contents

- [Alerts](#alerts)
- [useGuardedWrite](#useguardedwrite)
- [UndoToast](#undotoast)
- [First run](#first-run)

## Alerts

`showNotice`, `showConfirm` and `showDestructiveConfirm` open the system's own alert, not HeroUI's
`Dialog`, which VoiceOver already reads. Each takes the content and the app's `AlertLabels`;
`useAlerts()` returns all three with the labels `UiProvider` holds, which is how a component calls
them:

```tsx
const { showNotice, showConfirm, showDestructiveConfirm } = useAlerts();

showNotice({ title: t("saveFailed"), message: t("tryAgain") });
showConfirm({
  title: t("syncFailed"),
  confirmText: t("tryAgain"),
  onConfirm: () => sync(),
});
showDestructiveConfirm({
  title: t("deleteEntry"),
  confirmText: t("delete"),
  onConfirm: () => deleteEntry(id),
});
```

| content       | default                           | what it does                        |
| ------------- | --------------------------------- | ----------------------------------- |
| `title`       | required                          | the alert's title                   |
| `message`     |                                   | the text under it                   |
| `dismissText` | `labels.done`, or `labels.cancel` | the button that backs out           |
| `onDismiss`   |                                   | runs when that button is pressed    |
| `confirmText` | `labels.confirm`                  | the button that acts (confirm only) |
| `onConfirm`   |                                   | runs on it (confirm only)           |

- `confirmText` is always the button that acts. `showConfirm` draws it plain, for a step that loses
  nothing, such as Try Again; `showDestructiveConfirm` draws it as destructive.
- `onConfirm` is synchronous: a rejected promise there reports nothing and shows nothing. Do the
  async work in the caller, inside [`useGuardedWrite`](#useguardedwrite).
- A notice has one button, `dismissText`; a confirm has two.

## useGuardedWrite

`useGuardedWrite<Operation>(operation, notice)` returns a function that runs one write at a time and
reports and shows what a failed one did:

```tsx
import type { Operation } from "@/infra/error-reporting";

const guard = useGuardedWrite<Operation>("entry.save", {
  title: t("saveFailed"),
  message: t("tryAgain"),
});

<Button onPress={() => guard(() => saveEntry(draft))}>
  <Button.Label>{t("save")}</Button.Label>
</Button>;
```

- `Operation` is the app's own union, the one it passes `createErrorReporter<Operation>()`. A tag
  outside it fails `tsc`, and so does a call that names no union. Add the write's tag to the union
  first.
- A second call while one is in flight does nothing. The guard is a ref, not state: two taps in one
  frame both see the render before `isDisabled` lands, and only a ref closes that frame.
- The guard belongs to one hook instance, not to a screen. Two `useGuardedWrite` calls on one
  screen each run their own write at once; share one guard to share one write in flight.
- A write that throws calls the app's `onError(cause, { operation })` from `UiProvider`, then shows
  `notice` as a [notice](#alerts). Without an `onError` it only shows the notice.
- A throw from `onError` does not skip the notice, and the promise from the guard still settles.
  The error is rethrown on a later task, where React Native's global handler, and Sentry with it,
  receives it.
- After the failure the next call runs: a tap retries.

## UndoToast

A HeroUI toast with one action, such as "Removed Kate · Undo". A tap on the action hides the toast,
then calls `onUndo`. At the accessibility text sizes the action drops under the label, as a side by
side one would squeeze the label to a letter a line. `UNDO_MS`, 6000, is how long it stays.

```tsx
// src/modules/people/use-remove-person.tsx
import { UNDO_MS, UndoToast } from "@byarcadia-app/ui";
import { useToast } from "heroui-native";

const { toast } = useToast();

toast.show({
  duration: UNDO_MS,
  component: (props) => (
    <UndoToast
      {...props}
      label={t("people.removed", { name })}
      actionLabel={t("common.undo")}
      onUndo={() => void restore(removed)}
    />
  ),
});
```

It takes every prop HeroUI hands a toast's `component`, and `label`, `actionLabel` and `onUndo`.
It sets no placement of its own: it sits where `UiProviders`' `toastPlacement` puts every toast,
HeroUI's `top` when absent. An app that shows toasts at the bottom passes `"bottom"` and `focus`
there, and each toast stands [over what the screen in front ends with](providers.md#where-a-toast-stands).

## First run

`FirstRunGate` and `createRedirectSystemPath` keep a launch from rendering past a first-run flow
such as onboarding. The app passes its flag as a synchronous read, such as `getStored` of its storage
registry; the Package reads no storage.

`FirstRunGate` is the index route, not a wrapper in the root layout, which would hold the splash
screen. It reads the flag once and replaces with `homeHref` or `firstRunHref`, once, also under
StrictMode, on the router `UiProvider` holds, and renders nothing. Its layout effect queues the
replace as early as React allows; expo-router runs the queue in an effect, so the replace lands
after the first commit:

```tsx
// src/app/index.tsx
export default function Index() {
  return (
    <FirstRunGate
      isComplete={() => getStored("onboardingComplete")}
      firstRunHref="/(app)/(onboarding)/intro"
      homeHref="/(app)/(tabs)"
    />
  );
}
```

`createRedirectSystemPath` is the guard for `+native-intent.tsx`. Every URL from outside the app
passes it before it routes, a plain launch too, so a link cannot render past the gate. It reads the
flag for each link and never subscribes:

```tsx
// src/app/+native-intent.tsx
export const redirectSystemPath = createRedirectSystemPath({
  isComplete: () => getStored("onboardingComplete"),
  gateHref: "/",
});
```

| link                     | before the first run                 | after it | after it, unreadable |
| ------------------------ | ------------------------------------ | -------- | -------------------- |
| cold (`initial` is true) | `gateHref`, the gate or first screen | the path | `gateHref`           |
| warm (the app is open)   | dropped (`null`)                     | the path | dropped (`null`)     |

A warm link is dropped because `gateHref` would stack the first run over the screen on show.

An app that opens its onboarding as a modal over the first screen needs the guard as well, and no
`FirstRunGate`: `isComplete` reads the flag the onboarding sets as the person finishes it, and
`gateHref` is `"/"`, the first screen, which the app opens the onboarding over. The table holds for
it: until the flag is true every link stops there, one to a real screen too. Without the guard a link
no route matches ends in `+not-found`, whose `router.dismissTo("/")` closes the unread onboarding,
`gestureEnabled: false` or not.

An unreadable link is one the router throws on. The router takes the address out of a development
launch link, such as `myapp://expo-development-client/?url=…` or `myapp://x?__expo_url=…`, in a
Release build too, and throws on one that is no valid URL, such as `http://[`, which would end the
app at launch. The app writes no check of its own.

`+native-intent.tsx` runs outside React, so the guard takes no router. An app whose links open a detail
calls the guard first, then opens the path it returns as the `byarcadia-app-stack-rules` skill says.
