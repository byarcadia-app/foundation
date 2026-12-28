---
"@byarcadia-app/payments": patch
---

`useOfferings` gives an exact saving its whole number: from 4 to 3.2, `annualDiscountPercentage`, `rescueOffsetDiscountPercentage` and `rescueLifetimeDiscountPercentage` are 20, where 0.10.0 gives 19. A saving of 19.9% stays 19. An app that shows an offer from a least saving, such as 20%, shows it for prices that save exactly that. Nothing breaks: no export changes.
