---
"@byarcadia-app/scripts": minor
---

An offer's prices file can name the full price it belongs to and the smallest discount: `"fullPrice": { "file": "store/pricing/prices.json", "minimumDiscount": 0.2 }`. For such a file `bascripts store pricing` fails on a price under the full price by less than that, and on a territory only one of the two files sets; `bascripts store price-levels` prices the territories the full price sets and lowers each offer that is too near, the anchor's and the base territory's prices kept; and the new `bascripts store discounts --prices <file>` prints the full price, the offer and the discount of every territory. A file with no `fullPrice` works as before, so nothing breaks. An app with scripts of its own for this adds `fullPrice` to its offer's file, checks it with `bascripts store pricing --offline --prices <file>` and deletes them.
