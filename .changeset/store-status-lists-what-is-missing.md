---
"@byarcadia-app/scripts": minor
---

`bascripts store status` prints what the editable version in App Store Connect still misses before it can go to App Review: the version and its build, each locale's listing and 6.9" screenshots, the price, the in-app purchases, the age rating, the review details and the privacy policy URL, as `asc` reads them. It exits 1 while something is missing and only reads. What `asc` cannot read, such as the App Privacy answers, is listed to check by hand. Nothing breaks. An app adds `"store:status": "bascripts store status"` to its scripts.
