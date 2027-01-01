# The analytics switch

Part of the `byarcadia-app-analytics` skill. Read it to turn analytics off or on, or to give the install a new id.

## The switch

| function             | what it does                                                                      |
| -------------------- | --------------------------------------------------------------------------------- |
| `turnAnalyticsOff()` | writes the switch off, opts out, sends `analytics_opted_out` and drops the rest   |
| `turnAnalyticsOn()`  | writes the switch on, builds the client the launch did not, and opts back in      |
| `resetAnalytics()`   | flushes, then gives the install a new id, and opts out again if the switch is off |

- Both turns write the switch before their first `await`, so the settings switch moves at once.
- `turnAnalyticsOff` stops new events at once, flushes once, then drops every event the flush did not
  deliver, offline `analytics_opted_out` among them: the SDK would send them again later, opted out
  or not. The next launch builds no client.
- `resetAnalytics` keeps the install's build and version, so the lifecycle events do not fire as
  a fresh install. It keeps the described person properties too. Offline, the queue stays and leaves
  later, each event under the id it was captured with.
- A deletion of all data keeps the switch: with `@byarcadia-app/storage`, `analyticsEnabled` has the
  owner `"app"` in `createDeletion`, so it is never cleared.
