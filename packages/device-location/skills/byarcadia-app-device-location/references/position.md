# Reading the position

Part of the `byarcadia-app-device-location` skill. Read it to take the phone's position once.

## readPosition

`readPosition({ timeoutMs })` takes one approximate reading, and only with the permission. It
resolves a `PositionReading`:

| `status`       | holds                   | when                                                             |
| -------------- | ----------------------- | ---------------------------------------------------------------- |
| `read`         | `latitude`, `longitude` | the permission was granted before and after the reading          |
| `noPermission` |                         | the permission was missing before, during or right after reading |

- `timeoutMs` bounds all of it, the permission reads included. It rejects with an `Error` that says
  the reading timed out, so a reading with no fix never holds the next one back.
- It rejects with the SDK's own error when the phone has no position, or when the permission would
  not read after a failed reading.
- A reading refused because the permission just went is `noPermission`, not a failure.
