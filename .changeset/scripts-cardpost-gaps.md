---
"@byarcadia-app/scripts": minor
---

**Breaking:** `readLadder` names what it prices, the app or an in-app purchase, as a `Priced` object in place of the app's id.

```diff
- readLadder(asc, app, "POL");
+ readLadder(asc, { app }, "POL");
```

- `bascripts store pricing` prices an in-app purchase when `prices.json` names `inAppPurchase`, its numeric App Store Connect id. A free app keeps its Non-Consumable licence's prices in git this way, and the app's own price is untouched. `readEqualized` takes the same `Priced` as an optional third argument for an in-app purchase's price point.
- A Blocked term that opens with `indexed:` holds only the name, the subtitle and the keywords, so the description may name it in a "Not affiliated with" line.
- `bascripts licences` leaves a local Expo module of the app's `modules/` off the list, where it failed with `<module>@ ships, but no production dependency installs it`.
