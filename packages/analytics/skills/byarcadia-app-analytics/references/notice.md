# Telling people

Part of the `byarcadia-app-analytics` skill. Read it to tell people that the app counts usage, or to ask them first.

## The notice

The switch is on by default, so the app says so where people see it, in three places
([ADR 0024](https://github.com/byarcadia-app/foundation/blob/main/docs/adr/0024-an-app-tells-people-that-it-counts-usage.md)):

- **The first screen of the introduction** holds one line of small text with a link to the privacy
  policy: the app counts how it is used, what for, and where to turn that off. It is a statement, with
  no button and no question of its own. For example: "Daybook counts which features are used, never
  what you write. You can turn this off in Settings. Privacy Policy".
- **Settings** holds the switch, with a line under it that says what it covers and what is still sent
  while it is off, such as crash reports.
- **The privacy policy** names what is sent, what for, PostHog as the processor and where it stores
  the data, the random id of the install, how long the data is kept and how to turn it off.

Each line holds only what the code does: check it against the registry and against
[what the SDK adds](tracking.md#the-allowlist). A new kind of data changes all three.

In the PostHog project, turn on "Discard client IP data".

A version that adds the notice to a released app keeps each person's switch as it is.

## Asking first

A notice is not consent. An app whose owner wants consent stores the switch with `default: false`,
and calls `turnAnalyticsOn()` once the person says yes. Until then no client exists and nothing is
sent.
