# @byarcadia-app/biometrics

Biometric unlock for Expo apps, on the app's own
[expo-local-authentication](https://docs.expo.dev/versions/latest/sdk/local-authentication/).
`createBiometrics` turns the module into four calls. `canAuthenticate` and
`useBiometricAvailability` say whether the device can unlock with Face ID, Touch ID or a
fingerprint; `authenticate` shows the system prompt; `useBiometricLock` keeps the app's content
covered behind it, and covers it again each time the app leaves the foreground. The app keeps the
lock switch in its own storage and passes a read of it in.

The code comes from Grateful Me at
[`7093192f`](https://github.com/byarcadia-app/grateful-me-app-v2/commit/7093192f12926283e78363b0402012cf8720e13a):
`src/modules/biometrics/utils/authenticate.ts`, `hooks/use-face-id-availability.ts`,
`hooks/use-face-id-lock.ts` and `utils/storage.ts`, and the order of the prompt and the write in
`src/modules/settings/components/face-id-switch.tsx`. Its overlay, `components/face-id-lock.tsx`,
stays in the app. Grateful Me keeps its own copy.

## Setup

The app installs expo-local-authentication, adds its config plugin with the text iOS shows when it
asks for Face ID, and passes the module in. The Package never imports expo-local-authentication:
the SDK's peer is all of `expo`, so its version follows the app's Expo SDK. The SDK is a native
module, so the development build needs a rebuild.

```bash
pnpm add @byarcadia-app/biometrics
pnpm expo install expo-local-authentication
```

```ts
// app.config.ts
plugins: [
  ["expo-local-authentication", { faceIDPermission: "Face ID keeps your journal yours alone." }],
],
```

```ts
// src/utils/biometrics.ts
import { createBiometrics } from "@byarcadia-app/biometrics";
import * as LocalAuthentication from "expo-local-authentication";

import { captureException } from "./error-reporter";

export const { canAuthenticate, authenticate, useBiometricAvailability, useBiometricLock } =
  createBiometrics({
    localAuthentication: LocalAuthentication,
    onError: captureException,
  });
```

The lock switch is an entry of the app's own storage, off by default: content nobody asked to lock
stays open. With `@byarcadia-app/storage`:

```ts
// src/utils/storage.ts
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
// src/components/biometric-cover.tsx
import { useBiometricLock } from "@/utils/biometrics";
import { getStored } from "@/utils/storage";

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
    <View style={StyleSheet.absoluteFill}>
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

| peer dependency | version   |
| --------------- | --------- |
| `react`         | `^19.0.0` |
| `react-native`  | `>=0.86`  |

The Package ships ESM with type declarations. An app with a release-age gate lists
`@byarcadia-app/*` under `minimumReleaseAgeExclude` in its `pnpm-workspace.yaml`: one owner
publishes every byArcadia Package, and a fix to one releases the Packages that depend on it the same
day.

## createBiometrics

`createBiometrics(config)` returns a `Biometrics`:

| field                 | type                                       |                                                                                      |
| --------------------- | ------------------------------------------ | ------------------------------------------------------------------------------------ |
| `localAuthentication` | `LocalAuthenticationModule`                | the app's module: `import * as LocalAuthentication from "expo-local-authentication"` |
| `onError`             | `(cause, { operation }) => void`, optional | called with each SDK call that throws                                                |

- `LocalAuthenticationModule` holds only the three calls the Package makes: `hasHardwareAsync`,
  `isEnrolledAsync` and `authenticateAsync`. expo-local-authentication's module passes as it is.
- Create it once, at module scope, and export its calls: the hooks it returns are the app's hooks.

## Checking the device

| call                         | returns                                                        |
| ---------------------------- | -------------------------------------------------------------- |
| `canAuthenticate()`          | `Promise<boolean>`: the hardware **and** an enrolled biometric |
| `useBiometricAvailability()` | `boolean \| null`: `null` while the device answers             |

- A sensor with nothing enrolled can never pass the prompt, so it reads `false`.
- A throw from the SDK reads `false`, so the app hides its switch and leaves the content open, the
  safe way to be wrong. The throw reaches `onError` (see [Errors](#errors)).
- `useBiometricAvailability` asks once, when it mounts. The answer arrives within milliseconds; a
  caller that treats `null` as "not yet" decides nothing on it.

## authenticate

`authenticate(promptMessage)` shows the system prompt with the app's text and resolves
`Promise<boolean>`:

- `true` only on a success. A cancel, a failed match, a lockout and a throw all resolve `false`;
  only the throw reaches `onError`.
- The device passcode stays a fallback (`disableDeviceFallback: false`), so a person whose face is
  not recognised is never locked out.
- `promptMessage` must not be empty: expo-local-authentication throws on an empty one, which
  resolves `false`.

## useBiometricLock

`useBiometricLock(options)` returns a `BiometricLock`:

| option          | type            |                                                       |
| --------------- | --------------- | ----------------------------------------------------- |
| `promptMessage` | `string`        | what the system prompt says, in the app's language    |
| `isEnabled`     | `() => boolean` | reads the lock switch from the app's storage, at once |

| field         | type         |                                               |
| ------------- | ------------ | --------------------------------------------- |
| `isLocked`    | `boolean`    | the app covers its content while it is `true` |
| `isPrompting` | `boolean`    | the system prompt is open                     |
| `unlock`      | `() => void` | prompts again, as from a button on the cover  |

- `isLocked` starts from `isEnabled()`, read synchronously at the first render, so no frame of the
  content paints before the cover. A lock that starts locked prompts at once.
- A success unlocks. A cancel or a failure keeps it locked until `unlock()` or the next return to
  the foreground.
- When the app moves to `inactive` or `background`, the lock reads `isEnabled()` and locks while it
  is `true`. `inactive` covers the app switcher and Control Center, so the content is covered before
  iOS takes the snapshot shown there. The switch is read at each move; nothing subscribes to it.
- When the app returns to `active` locked, it prompts.
- The prompt moves the app to `inactive` itself. While it is open, and for 300 ms after it settles,
  the lock ignores the app's moves, so it never re-locks under its own prompt, and a cancel does not
  bring the prompt straight back. `unlock()` does nothing in that time either.
- The Package keeps no key. The app writes the switch itself, as its settings switch does.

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
  listener after it. A throw from `onError` rejects the promise of `canAuthenticate()` or
  `authenticate()`, and the two hooks leave that rejection unhandled. `useBiometricLock` can still
  prompt after it; `useBiometricAvailability` stays `null`.

## Testing

The Package ships no `./testing` entry: it reaches the SDK only through the module the app passes
in. In the app's tests, pass a fake in its place that holds what this table lists:

| member              | the Package calls it with                         | and reads                           |
| ------------------- | ------------------------------------------------- | ----------------------------------- |
| `hasHardwareAsync`  | nothing                                           | a `boolean`                         |
| `isEnrolledAsync`   | nothing                                           | a `boolean`                         |
| `authenticateAsync` | `{ promptMessage, disableDeviceFallback: false }` | `success`, a `boolean`, and no more |

```ts
const localAuthentication: LocalAuthenticationModule = {
  hasHardwareAsync: () => Promise.resolve(true),
  isEnrolledAsync: () => Promise.resolve(true),
  authenticateAsync: () => Promise.resolve({ success: false }),
};
const biometrics = createBiometrics({ localAuthentication });
```

## Agent skill

The Package ships an agent skill for the Consumer App's coding agent,
`skills/byarcadia-app-biometrics/`, beside `CHANGELOG.md`. It covers the setup in an Expo Router
app, the cover, the settings switch and the migration between versions, for the version installed.
Link it into the app's `.agents/skills/` and `.claude/skills/` once:

```bash
pnpm dlx skills@1.7.4 experimental_sync
```

The link points into `node_modules`, so each later install of the Package brings its own skill.

## License

MIT
