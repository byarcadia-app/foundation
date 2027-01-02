# Telling people

Part of the `byarcadia-app-analytics` skill. Read it to tell people that the app counts usage, or to ask them first.

## The notice

The switch is on by default, so the app says so where people see it, in three places
([ADR 0024](https://github.com/byarcadia-app/foundation/blob/main/docs/adr/0024-an-app-tells-people-that-it-counts-usage.md)):

- **A page of the introduction**, the first unless the app picks a later one, holds one line of
  small text with a link to the privacy policy: the app counts how it is used, what for, and where
  to turn that off. It is a statement, with no button and no question of its own. For example:
  "Daybook counts which features are used, never what you write. You can turn this off in Settings.
  Privacy Policy".
- **Settings** holds the switch, with a line under it that says what it covers and what is still sent
  while it is off, such as crash reports.
- **The privacy policy** names what is sent, what for, PostHog as the processor and where it stores
  the data, the random id of the install, how long the data is kept and how to turn it off.

Each line holds only what the code does: check it against the registry and against
[what the SDK adds](tracking.md#the-allowlist). A new kind of data changes all three.

A person who skips the introduction before a later page does not see the notice there. An app that
picks a later page accepts that, and records the choice in an ADR of its own.

A version that adds the notice to a released app keeps each person's switch as it is.

## Asking first

A notice is not consent. An app whose owner wants consent stores the switch with `default: false`,
and calls `turnAnalyticsOn()` once the person says yes. Until then no client exists and nothing is
sent.

## The IP address

Each request reaches PostHog with the IP address. Two things decide what PostHog keeps from it:

- **The lookup of a place** is off: every event carries `$geoip_disable`, on which PostHog's
  [GeoIP transformation returns the event unchanged](https://github.com/PostHog/posthog/blob/91bf421c3992a75773e7b2a5194978f76b57fa22/nodejs/src/cdp/templates/_transformations/geoip/geoip.template.ts#L33-L36).
  With `disableGeoip: false` it adds the city, region, country, postal code and coordinates of the
  address to the event and the person profile.
- **"Discard client IP data"**, a setting of the PostHog project, keeps the address itself off the
  stored events. Turn it on. It does not stop the lookup:
  [transformations run before the address is discarded](https://posthog.com/docs/privacy/data-collection#location-data-when-ips-are-discarded),
  and they can still use it, bot detection among them.

That page does not say what else keeps the address, such as request logs, or that a transformation
the project adds honours the mark. Nothing shows that what the SDK's native plugin sends, for
session replay and native crash reports, carries it.

Phones that run a release without the mark are still looked up.
[Disabling the GeoIP transformation](https://posthog.com/docs/privacy/data-collection#location-data-when-ips-are-discarded)
in the project stops that too. Places PostHog has stored stay, with either one.

## App Privacy

What the lookup changes in the answers of App Store Connect, by
[Apple's definitions](https://developer.apple.com/app-store/app-privacy-details/):

| lookup | declare for analytics                         |
| ------ | --------------------------------------------- |
| off    | no location                                   |
| on     | Location, Coarse Location, used for Analytics |

Coarse Location is a reading of those definitions. Apple draws the line to Precise Location at a
latitude and longitude with three decimals, and PostHog writes coordinates with more. They are the
coordinates of the area the address belongs to, stored with an accuracy radius, and Apple gives
Approximate Location Services as an example of Coarse. Apple's page does not name a lookup by IP: an
owner who goes by the decimals declares Precise Location.

Coarse Location sits on the same events and profile as the app's Product Interaction, so answer
whether it is linked to the person as for that one. Apple asks an app that keeps IP addresses to
declare what it uses them for: keep "Discard client IP data" on, or declare that too. With the lookup
on, the privacy policy also says that PostHog works out an approximate place from the IP address.
