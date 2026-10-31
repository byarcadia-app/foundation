---
"@byarcadia-app/payments": minor
---

`usePayments()` gives `willRenew` and `customerInfoError`, the start-up read's failure.
`devOverride` stands in for the store's entitlement in a development build; a Release build ignores
it. `useRestore` restores from any screen. A paywall runs one purchase or restore at a time, even
when tapped twice in one frame.
