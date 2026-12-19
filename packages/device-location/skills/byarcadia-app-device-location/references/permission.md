# The location permission

Part of the `byarcadia-app-device-location` skill. Read it to ask for the location permission or show it.

## createDeviceLocation

`createDeviceLocation({ location, onError? })` takes the fields the Setup section of `SKILL.md`
lists, and returns `{ readLocationPermission, requestLocationPermission, readPosition,
useLocationPermission }`. The first two and the hook are below;
[readPosition](position.md#readposition) takes the position.

## The permission

`readLocationPermission()` and `requestLocationPermission()` resolve a `LocationPermission`:

| value      | meaning                                                                            |
| ---------- | ---------------------------------------------------------------------------------- |
| `granted`  | the app may read the position                                                      |
| `notAsked` | the person was never asked, or an Allow Once has expired                           |
| `denied`   | the person refused, or Screen Time restricts it: the system reports both as denied |

- `readLocationPermission()` asks the system every time and caches nothing, since Settings can change
  the answer between two calls. It rejects when the system would not answer.
- `requestLocationPermission()` shows the system dialog, so call it only from a person's tap. When
  the permission is granted, or the system no longer asks, it shows no dialog and resolves the
  permission as it stands.

```tsx
const allow = async () => {
  if ((await requestLocationPermission()) === "denied") {
    Linking.openSettings();
  }
};
```

## useLocationPermission

`useLocationPermission()` returns `{ permission, refresh }`:

- `permission` is `null` until the first read answers, then a `LocationPermission`.
- The hook reads on mount and at every return to the foreground, so a change made in Settings
  reaches the screen.
- `refresh()` reads again, as after the app's own request, and resolves what it read. Only the
  latest read sets the state: an older read that answers late leaves it alone.
