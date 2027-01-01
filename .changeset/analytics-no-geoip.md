---
"@byarcadia-app/analytics": minor
---

**Breaking:** PostHog looks up no place for the IP address of an app's events. `createClient`
receives `disableGeoip: true`, every event carries `$geoip_disable`, and the events and person
profiles get no city, region, country, postal code or coordinates. An app whose insights read them
turns the lookup back on after the spread:

```diff
- new PostHog(apiKey, { ...options, host });
+ new PostHog(apiKey, { ...options, disableGeoip: false, host });
```

An app that keeps the default changes its texts where they name a location: drop Coarse Location from
App Privacy when analytics was the only reason for it, and drop the city or country from the privacy
policy. Places PostHog has stored stay, and events an older version queued and had not delivered
leave without the mark. An app that turns the lookup on declares Coarse Location and says in its
policy that PostHog works out an approximate place from the IP address. "Discard client IP data" in
the project does not stop the lookup; `references/notice.md` of the Package skill says what it does.
