# Testing an app that uses device-location

Part of the `byarcadia-app-device-location` skill. Read it to write a test over the `./testing` fake.

## Testing

`@byarcadia-app/device-location/testing` gives a test the module `createDeviceLocation` takes.
`createFakeLocation(permission)` returns a fresh one on every call, so a screen renders on Node
without the native module and without `vi.mock`. It imports no test runner. The app swaps
`react-native` itself, as any React Native test on Node does. A test starts it from a permission
response, sets what the dialog and the reading answer, and passes it in:

```ts
import {
  createFakeLocation,
  GRANTED,
  NOT_ASKED,
  WARSAW,
} from "@byarcadia-app/device-location/testing";

it("reads the position once the person allows it", async () => {
  const location = createFakeLocation(NOT_ASKED);
  location.answer = GRANTED;
  const { requestLocationPermission, readPosition } = createDeviceLocation({ location });

  await requestLocationPermission();

  await expect(readPosition({ timeoutMs: 10_000 })).resolves.toEqual({ status: "read", ...WARSAW });
});
```

| export                                                                   | holds                                                                        |
| ------------------------------------------------------------------------ | ---------------------------------------------------------------------------- |
| `GRANTED`, `NOT_ASKED`, `DENIED`                                         | permission responses; `ALLOW_ONCE_EXPIRED` and `RESTRICTED` name two of them |
| `WARSAW`                                                                 | the position the fake reads                                                  |
| `createFakeLocation(permission)`                                         | the module                                                                   |
| `fake.permission`, `fake.answer`, `fake.position`, `fake.readPermission` | what a read, the dialog and a reading answer: set them                       |
| `fake.requests`                                                          | how many times the dialog showed                                             |
