# @byarcadia-app/biometrics

Biometric unlock for Expo apps, on the app's own
[expo-local-authentication](https://docs.expo.dev/versions/latest/sdk/local-authentication/).
`createBiometrics` turns the module into four calls. `canAuthenticate` and
`useBiometricAvailability` say whether the device can unlock with Face ID, Touch ID or a
fingerprint; `authenticate` shows the system prompt; `useBiometricLock` keeps the app's content
covered behind it, and covers it again each time the app leaves the foreground. The app keeps the
lock switch in its own storage and passes a read of it in.

## Install

```bash
pnpm add @byarcadia-app/biometrics
pnpm expo install expo-local-authentication
```

## Peers

| peer dependency | version   |
| --------------- | --------- |
| `react`         | `^19.0.0` |
| `react-native`  | `>=0.88`  |

## Setup

The app installs expo-local-authentication, adds its config plugin with the text iOS shows when it
asks for Face ID, and passes the module in. The Package never imports expo-local-authentication:
the SDK's peer is all of `expo`, so its version follows the app's Expo SDK. The SDK is a native
module, so the development build needs a rebuild.

```ts
// app.config.ts
plugins: [
  ["expo-local-authentication", { faceIDPermission: "Face ID keeps what is yours to you alone." }],
],
```

```ts
// src/infra/biometrics/index.ts
import { createBiometrics } from "@byarcadia-app/biometrics";
import * as LocalAuthentication from "expo-local-authentication";

import { captureException } from "@/infra/error-reporting";

export const { canAuthenticate, authenticate, useBiometricAvailability, useBiometricLock } =
  createBiometrics({
    localAuthentication: LocalAuthentication,
    onError: captureException,
  });
```

The lock switch is an entry of the app's one storage registry, off by default: content nobody asked to lock
stays open. With `@byarcadia-app/storage`:

```ts
// src/infra/storage/index.ts
export const { getStored, setStored, useStored } = createStorage(mmkv, {
  biometricLockEnabled: {
    key: "@my-app/biometric-lock-enabled",
    schema: z.boolean(),
    default: false,
  },
});
```

The app renders its own cover from `useBiometricLock`, above every screen, and hides the button
while the prompt is open:

```tsx
// src/modules/app-lock/biometric-cover.tsx
import { useBiometricLock } from "@/infra/biometrics";
import { getStored } from "@/infra/storage";

export function BiometricCover() {
  const { t } = useTranslation();
  const { isLocked, isPrompting, unlock } = useBiometricLock({
    promptMessage: t("lock.prompt"),
    isEnabled: () => getStored("biometricLockEnabled"),
  });

  if (!isLocked) {
    return null;
  }

  return (
    <View className="absolute inset-0 items-center justify-center bg-background">
      {isPrompting ? null : <Button title={t("lock.unlock")} onPress={unlock} />}
    </View>
  );
}
```

```tsx
// src/app/_layout.tsx
export default function RootLayout() {
  return (
    <AppProvider>
      <Stack />
      <BiometricCover />
    </AppProvider>
  );
}
```

The settings switch is mounted only where `useBiometricAvailability()` is `true`. It prompts before
it turns the lock on, since a lock nobody can open loses the content, and turns it off without one:

```tsx
export function BiometricLockSwitch() {
  const { t } = useTranslation();
  const [isEnabled, setEnabled] = useStored("biometricLockEnabled");
  const toggle = async () => {
    if (isEnabled) {
      setEnabled(false);
    } else if (await authenticate(t("settings.lock.prompt"))) {
      setEnabled(true);
    }
  };

  return <Switch value={isEnabled} onValueChange={() => void toggle()} />;
}
```

## Exports

<!-- oxfmt-ignore -->
| export | what it does | docs |
| --- | --- | --- |
| `createBiometrics` | Turns the app's expo-local-authentication into the device check, the prompt and the lock. | [prompt] [lock] |

[prompt]: skills/byarcadia-app-biometrics/references/device-and-prompt.md
[lock]: skills/byarcadia-app-biometrics/references/app-lock.md
[testing]: skills/byarcadia-app-biometrics/references/testing.md

## Errors

The Package shows nothing: its answers carry no reason, so the app has nothing to show beyond its
own cover. Every SDK call that throws reads as `false`: `canAuthenticate` says the device cannot
unlock, and `authenticate` says the person did not. The Package hands each throw to
`onError(cause, { operation })`, the shape of `error-reporting`'s `captureException`, so the app
passes one straight to the other:

| argument    | type                                  |                                        |
| ----------- | ------------------------------------- | -------------------------------------- |
| `cause`     | `unknown`                             | what expo-local-authentication threw   |
| `operation` | `"canAuthenticate" \| "authenticate"` | the Package's call, which read `false` |

- expo-local-authentication rejects with `UnavailabilityError` on a build without its native
  module, and then every call does. Each one reaches `onError`; `useBiometricLock` and
  `useBiometricAvailability` report through the call they make.
- A cancel, a failed match or a lockout is an answer, not a throw, and reaches no `onError`.
- `onError: captureException` type-checks when the app's `Operation` union lists `"canAuthenticate"`
  and `"authenticate"`.
- Without `onError`, the Package drops the throw.
- A throw from the app's own `isEnabled` reaches React at the first render, and from the `AppState`
  listener after it. A throw from `onError` changes no answer: the call still reads `false`, and the
  error is rethrown on a later task, where React Native's global handler, and Sentry with it,
  receives it. The handler treats a rethrow as fatal, and in a release build it ends the app once
  Sentry has sent the event.

## Testing

The Package ships no `./testing` entry: it reaches the SDK only through the module the app passes
in, so a test passes a fake. [Testing][testing] shows what the fake holds.

## Agent skill

The Package ships its Package skill for the Consumer App's coding agent,
`skills/byarcadia-app-biometrics/`, beside `CHANGELOG.md`. It covers the setup in an Expo Router
app, the cover, the settings switch and the migration between versions, for the version installed.
Link it into the app's `.agents/skills/` and `.claude/skills/` once:

```bash
pnpm dlx skills@1.10.0 sync -a claude-code -y
```

The link points into `node_modules`, so each later install of the Package brings its own skill.

## Source

The code comes from Grateful Me at
`7093192f`:
`src/modules/biometrics/utils/authenticate.ts`, `hooks/use-face-id-availability.ts`,
`hooks/use-face-id-lock.ts` and `utils/storage.ts`, and the order of the prompt and the write in
`src/modules/settings/components/face-id-switch.tsx`. Its overlay, `components/face-id-lock.tsx`,
stays in the app. Grateful Me keeps its own copy.

## License

MIT
