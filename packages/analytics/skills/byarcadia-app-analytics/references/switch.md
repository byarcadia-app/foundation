# The analytics switch

Part of the `byarcadia-app-analytics` skill. Read it to turn analytics off or on, or to give the install a new id.

## The switch

| function             | what it does                                                                      |
| -------------------- | --------------------------------------------------------------------------------- |
| `turnAnalyticsOff()` | writes the switch off, sends and flushes `analytics_opted_out`, then opts out     |
| `turnAnalyticsOn()`  | writes the switch on, builds the client the launch did not, and opts back in      |
| `resetAnalytics()`   | flushes, then gives the install a new id, and opts out again if the switch is off |

- Both turns write the switch before their first `await`, so the settings switch moves at once.
- `turnAnalyticsOff` opts out when the flush fails offline, then rejects with the failure. The
  next launch builds no client.
- `resetAnalytics` keeps the install's build and version, so the lifecycle events do not fire as
  a fresh install. It keeps the described person properties too. A flush that fails offline does
  not hold it back: the queue leaves under the new id.
- A data wipe that clears the app's storage keeps the switch: read it before the wipe and write
  it back after.
