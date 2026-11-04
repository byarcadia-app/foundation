---
"@byarcadia-app/analytics": patch
---

The skill's "Events from another Package" tracks `@byarcadia-app/payments`' events with no guard:
the registry declares each one with every prop, and the handler passes each event to `track` as it
arrives.
