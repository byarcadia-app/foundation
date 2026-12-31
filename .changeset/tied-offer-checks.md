---
"@byarcadia-app/scripts": minor
---

**Breaking:** `store pricing` fails on an offer, a prices file with `fullPrice`, when it and the
full price's file carry different `priceLevels`, when either names no `inAppPurchase`, or when both
name the same one. Give the two files the same `priceLevels`, and each its own in-app purchase:

```diff
  // store/pricing/prices.json, the full price
+ "inAppPurchase": "1111111111",
  "priceLevels": { "anchor": "POL", "floor": 0.3, "keepAbove": 0.9, ... }

  // store/pricing/offer.json
+ "inAppPurchase": "2222222222",
- "priceLevels": { "anchor": "POL", "floor": 0.4, "keepAbove": 0.9, ... }
+ "priceLevels": { "anchor": "POL", "floor": 0.3, "keepAbove": 0.9, ... }
```
