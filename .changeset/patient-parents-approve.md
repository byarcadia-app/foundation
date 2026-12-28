---
"@byarcadia-app/payments": patch
---

`onPurchaseApproved` runs for an Ask to Buy approval that comes after a restore found nothing, or after another purchase completed without the entitlement. In 0.10.0 either one drops the wait: the approval turns `isPro` true and the callback stays silent. A restore or a purchase that grants the entitlement first still answers the person, with no callback. Nothing breaks: no export changes.
