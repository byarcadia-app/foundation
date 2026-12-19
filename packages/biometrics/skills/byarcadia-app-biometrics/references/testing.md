# Testing

Part of the `byarcadia-app-biometrics` skill. Read it to test code of the app that calls the Package.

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
