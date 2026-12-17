---
"@byarcadia-app/scripts": minor
---

Add `bascripts store price-levels` and `bascripts store shots-export`. `price-levels` derives the prices an app's price-level rule sets from the World Bank's pinned editions and Apple's equalized prices, for the app or an in-app purchase, and `--write` writes them to `prices.json`. The rule's numbers are the file's `priceLevels`; its policy is the app's `scripts/store/pricing/rule.ts`, passed in as `verdictOf`, `territoryStyle` and `snap`. `shots-export` renders the Board's Store shots with Playwright and names no font: a Board in system fonts needs no network, and a Board with Google Fonts is refused when a face does not load. `@byarcadia-app/scripts/store` exports the World Bank readers, `derive`, `differences`, `loadRule`, the rule types and the export's pure rules. No breaking change.
