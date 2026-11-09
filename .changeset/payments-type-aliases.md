---
"@byarcadia-app/payments": minor
---

**Breaking:** the exported types are `type` aliases in place of `interface`s, so declaration merging no longer extends them. `monthlyOffer`, `annualOffer` and `rescueOffer` of `usePaywall` take `undefined` where they are given, such as the value `useOfferings` returns.
