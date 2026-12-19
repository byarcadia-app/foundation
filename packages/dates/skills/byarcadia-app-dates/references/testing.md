# Testing

Part of the `byarcadia-app-dates` skill. Read it to test code of the app that calls the Package.

## Testing

The Package has no `./testing` entry: it calls no native module, so a test calls it as any function.
`@byarcadia-app/dates` loads no `react-native`, so a vitest run on Node imports it as is, with no
stand-in and no `server.deps.inline`. A test of `useNow` imports `@byarcadia-app/dates/react`, which
loads `react-native`: it needs the app's stand-in for `AppState`, aliased in its vitest config, and
fake timers (`vi.useFakeTimers()`, `vi.setSystemTime`).
Pass a language and a `Date`, or a number of seconds; a date or time label can read slightly
differently on Node than on a device (see [Peers](../SKILL.md#peers)). A test of `timeLabel` passes `hour12`, so the machine's locale does not decide the
hour cycle, and ICU writes the space before `AM` as a space or a narrow no-break space, by its
version.
