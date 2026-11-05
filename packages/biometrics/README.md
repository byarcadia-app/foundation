# @byarcadia-app/biometrics

Biometric unlock for Expo apps, on
[expo-local-authentication](https://docs.expo.dev/versions/latest/sdk/local-authentication/).
`canAuthenticate` and `useBiometricAvailability` say whether the device can unlock with Face ID,
Touch ID or a fingerprint; `authenticate` shows the system prompt; `useBiometricLock` keeps the
app's content covered behind it, and covers it again each time the app leaves the foreground. The
app keeps the lock switch in its own storage and passes a read of it in.

The code comes from Grateful Me at
[`7093192f`](https://github.com/byarcadia-app/grateful-me-app-v2/commit/7093192f12926283e78363b0402012cf8720e13a):
`src/modules/biometrics/utils/authenticate.ts`, `hooks/use-face-id-availability.ts`,
`hooks/use-face-id-lock.ts` and `utils/storage.ts`, and the order of the prompt and the write in
`src/modules/settings/components/face-id-switch.tsx`. Its overlay, `components/face-id-lock.tsx`,
stays in the app. Grateful Me keeps its own copy.

## Setup

The app installs expo-local-authentication and adds its config plugin, with the text iOS shows when
it asks for Face ID. The SDK is a native module, so the development build needs a rebuild. The
Package calls the SDK, which has no init:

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
import { useBiometricLock } from "@byarcadia-app/biometrics";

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

| peer dependency             | version    |
| --------------------------- | ---------- |
| `expo-local-authentication` | `>=57.0.0` |
| `react`                     | `^19.0.0`  |
| `react-native`              | `>=0.86`   |

The Package ships ESM with type declarations. An app with a release-age gate lists
`@byarcadia-app/*` under `minimumReleaseAgeExclude` in its `pnpm-workspace.yaml`: one owner
publishes every byArcadia Package, and a fix to one releases the Packages that depend on it the same
day.

## Checking the device

| export                       | returns                                                        |
| ---------------------------- | -------------------------------------------------------------- |
| `canAuthenticate()`          | `Promise<boolean>`: the hardware **and** an enrolled biometric |
| `useBiometricAvailability()` | `boolean \| null`: `null` while the device answers             |

- A sensor with nothing enrolled can never pass the prompt, so it reads `false`.
- A throw from the SDK reads `false`, so the app hides its switch and leaves the content open, the
  safe way to be wrong.
- `useBiometricAvailability` asks once, when it mounts. The answer arrives within milliseconds; a
  caller that treats `null` as "not yet" decides nothing on it.

## authenticate

`authenticate(promptMessage)` shows the system prompt with the app's text and resolves
`Promise<boolean>`:

- `true` only on a success. A cancel, a failed match, a lockout and a throw all resolve `false`.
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

The Package reports nothing and shows nothing. Every SDK call that throws, such as one on a build
without the native module, which rejects with `UnavailabilityError`, reads as `false`:
`canAuthenticate` says the device cannot unlock, and `authenticate` says the person did not. Its
answers carry no reason, so the app has nothing to show beyond its own cover.

A throw from the app's own `isEnabled` reaches React at the first render, and from the `AppState`
listener after it.

## Testing

`@byarcadia-app/biometrics/testing` stands in for `expo-local-authentication` in a Consumer App's
tests. A screen that checks the device or prompts renders on Node over it, without the native
module and without `vi.mock`. It imports no test runner. In the app's Vitest config, point the SDK
at it and inline the Package: Vitest hands a dependency to Node, which ignores the alias.

```ts
export default defineConfig({
  resolve: {
    alias: [
      {
        find: /^expo-local-authentication$/,
        replacement: "@byarcadia-app/biometrics/testing",
      },
    ],
  },
  test: {
    server: { deps: { inline: ["@byarcadia-app/biometrics"] } },
  },
});
```

The app swaps `react-native` itself, as any React Native test on Node does. A test then gives the
fake its answers:

```ts
import {
  fakeLocalAuthentication,
  resetFakeLocalAuthentication,
} from "@byarcadia-app/biometrics/testing";

beforeEach(() => resetFakeLocalAuthentication());

it("keeps the switch off when the person cancels the prompt", async () => {
  fakeLocalAuthentication.authenticateAsync = () =>
    Promise.resolve({ success: false, error: "user_cancel" });
  // …
});
```

After `resetFakeLocalAuthentication()` it is a device with the hardware and an enrolled biometric,
whose prompt succeeds. A test assigns any of the three calls on `fakeLocalAuthentication`, or spies
on one with the runner, as in `vi.spyOn(fakeLocalAuthentication, "authenticateAsync")`. The entry
exports `hasHardwareAsync`, `isEnrolledAsync` and `authenticateAsync`, the calls the Package makes,
which answer from `fakeLocalAuthentication`; any other export of the SDK is missing from it.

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
