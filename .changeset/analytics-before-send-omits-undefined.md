---
"@byarcadia-app/analytics": patch
---

`createBeforeSend` leaves `$set` and `$set_once` out of an event that carries none, in place of setting them to `undefined`.
