# The app lock

Part of the `byarcadia-app-biometrics` skill. Read it to cover the app behind a biometric lock.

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
