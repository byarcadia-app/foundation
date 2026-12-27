---
"@byarcadia-app/payments": minor
---

**Breaking:** `usePaywall` requires `termsUrl` and `privacyUrl`, on the main and the rescue paywall. Apple wants both links in an app that sells a subscription, and without a URL the button opened nothing.

```diff
- usePaywall({ variant: "rescue", rescueOffer });
+ usePaywall({ variant: "rescue", rescueOffer, termsUrl, privacyUrl });
```
