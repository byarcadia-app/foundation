---
name: byarcadia-app-biometrics
description: Set up, use and upgrade @byarcadia-app/biometrics, biometric unlock on the app's own expo-local-authentication for a byArcadia Expo Router app. The app passes the module to createBiometrics with an onError, keeps its lock switch in its storage and renders its own cover from useBiometricLock, which covers the content at launch and on each move to the background and prompts for Face ID, Touch ID or a fingerprint; canAuthenticate, useBiometricAvailability and authenticate check the device and prompt. Use when the app adds an app lock, a Face ID switch in settings, a prompt before a sensitive action, or bumps @byarcadia-app/biometrics to a version with breaking changes.
---

# @byarcadia-app/biometrics

This skill ships inside the Package, so it describes the version installed in
`node_modules/@byarcadia-app/biometrics`. Its README sections below are copied from that version's
README.

## When to reach for it

- The app locks its content behind Face ID, Touch ID or a fingerprint, at launch and each time it
  returns from the background, and a person turns the lock on in its settings.
- The app asks for a face before a sensitive action, such as an export, with `authenticate`.
- A screen shows a biometric option only where the device has the hardware and an enrolled
  biometric, with `useBiometricAvailability`.

Call expo-local-authentication directly for what the Package has no call for: the supported
authentication types, the enrolled security level, `cancelAuthenticate`, or a prompt with options
beyond its text, such as `biometricsSecurityLevel`.

## Set it up in an Expo Router app

Take these steps in order; the Setup section below holds the code they put in the app.

The paths below follow the layered `src/` of
[ADR 0012](https://github.com/byarcadia-app/foundation/blob/main/docs/adr/0012-consumer-apps-lay-out-src-in-layers.md).
An app with a layout of its own keeps it: put each file where the app keeps that kind of file, and
never move one the app has.

1. Read the app first:
   - `package.json`, for `@byarcadia-app/biometrics`, `@byarcadia-app/storage`,
     `@byarcadia-app/error-reporting` and `expo-local-authentication`;
   - `app.config.ts` or `app.json`, its storage registry, its error reporter, its root layout, and
     every place that imports `expo-local-authentication` today.
2. Install with pnpm, as the Install section below shows, and add the config plugin with the app's
   Face ID text. The SDK is a native module, so the development build needs a rebuild before it
   runs.
3. Create the app's calls once, in `src/infra/biometrics/index.ts`, with `import * as
   LocalAuthentication from "expo-local-authentication"` and `onError: captureException`
   from the app's error reporter. With `@byarcadia-app/error-reporting`, add the Package's
   `"canAuthenticate"` and `"authenticate"` to the app's list of operations.
4. Add the lock switch to the app's storage: a boolean, `false` by default.
5. Write the app's cover from `useBiometricLock`, in the app's own brand, and render it in the root
   layout after the navigator, so it sits above every screen. Hide its button while `isPrompting`.
6. Add the settings switch where `useBiometricAvailability()` is `true`: it prompts with
   `authenticate` before it turns the lock on, and turns it off without one.
7. Replace each direct `LocalAuthentication.authenticateAsync`, `hasHardwareAsync` and
   `isEnrolledAsync` call with the app's own from `src/infra/biometrics/index.ts`, so every prompt keeps
   the passcode fallback and every throw reaches `onError`.
8. Run the app's type check, then the app on a device: the simulator's Face ID is under Features.

<!-- README.md#install -->

## Install

```bash
pnpm add @byarcadia-app/biometrics
pnpm expo install expo-local-authentication
```

<!-- /README.md#install -->

<!-- README.md#peers -->

## Peers

| peer dependency | version   |
| --------------- | --------- |
| `react`         | `^19.0.0` |
| `react-native`  | `>=0.88`  |

<!-- /README.md#peers -->

<!-- README.md#setup -->

## Setup

The app installs expo-local-authentication, adds its config plugin with the text iOS shows when it
asks for Face ID, and passes the module in. The Package never imports expo-local-authentication:
the SDK's peer is all of `expo`, so its version follows the app's Expo SDK. The SDK is a native
module, so the development build needs a rebuild.

```ts
// app.config.ts
plugins: [
  ["expo-local-authentication", { faceIDPermission: "Face ID keeps your journal yours alone." }],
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

The lock switch is an entry of the app's own storage, off by default: content nobody asked to lock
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

<!-- /README.md#setup -->

<!-- README.md#createbiometrics -->

## createBiometrics

`createBiometrics(config)` returns a `Biometrics`:

| field                 | type                                       |                                                                                      |
| --------------------- | ------------------------------------------ | ------------------------------------------------------------------------------------ |
| `localAuthentication` | `LocalAuthenticationModule`                | the app's module: `import * as LocalAuthentication from "expo-local-authentication"` |
| `onError`             | `(cause, { operation }) => void`, optional | called with each SDK call that throws                                                |

- `LocalAuthenticationModule` holds only the three calls the Package makes: `hasHardwareAsync`,
  `isEnrolledAsync` and `authenticateAsync`. expo-local-authentication's module passes as it is.
- Create it once, at module scope, and export its calls: the hooks it returns are the app's hooks.

<!-- /README.md#createbiometrics -->

<!-- README.md#checking-the-device -->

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

<!-- /README.md#checking-the-device -->

<!-- README.md#authenticate -->

## authenticate

`authenticate(promptMessage)` shows the system prompt with the app's text and resolves
`Promise<boolean>`:

- `true` only on a success. A cancel, a failed match, a lockout and a throw all resolve `false`;
  only the throw reaches `onError`.
- The device passcode stays a fallback (`disableDeviceFallback: false`), so a person whose face is
  not recognised is never locked out.
- `promptMessage` must not be empty: expo-local-authentication throws on an empty one, which
  resolves `false`.

<!-- /README.md#authenticate -->

<!-- README.md#usebiometriclock -->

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

<!-- /README.md#usebiometriclock -->

<!-- README.md#errors -->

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

<!-- /README.md#errors -->

<!-- README.md#testing -->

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

<!-- /README.md#testing -->

## Migrate between versions

The changelog is the migration guide, and it ships in the Package:
`node_modules/@byarcadia-app/biometrics/CHANGELOG.md`.

1. Note the version the app has, from its `package.json` and lockfile.
2. Install the target version: `pnpm add @byarcadia-app/biometrics@<version>`. While the Package is
   0.x, each minor may break, and a caret range stays within one minor.
3. Read every changelog entry above the version the app had. Each one that opens with
   **Breaking:** shows its change as a diff, before and after: apply each one to the app.
4. An export marked `@deprecated` names its replacement in its doc comment, and goes away in a
   later minor. Replace each use; `typescript/no-deprecated` in the app's lint lists them.
5. Run the app's type check and tests, then the app.
