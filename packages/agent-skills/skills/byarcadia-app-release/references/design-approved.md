# Once the design is approved

Steps 1 to 6 of the `byarcadia-app-release` skill, whose table says who does each.

Step 1 comes before step 2, since the record takes the name. Steps 1 to 3 go first, since the files
under `store/` are filled from the record and Apple takes its time, so start step 3 at once. The price
of an in-app purchase waits for step 4. The rest run beside each other.

**1. Research and listing.** Write `store/listing/listing.json`, by "The brand and the Locales" in
[`store-data.md`](store-data.md). Then call the Skill tool for `byarcadia-app-keywords`: research, then
the listing proposal. The names it proposes fit guideline
[2.3.7](https://developer.apple.com/app-store/review/guidelines/#accurate-metadata). A name is only
known to be free once the record takes it, so have a second one agreed. Done when the dev has picked
and the record in `store/research/` holds the pick.

**2. Name and record.** The dev makes the record, with the picked name, by Apple's [add a new
app](https://developer.apple.com/help/app-store-connect/create-an-app-record/add-a-new-app/), with the
bundle id of `app.config.ts`. Then set up `store/` and take the first pull by
[`store-data.md`](store-data.md), and write the pick into `store/listing/` over it. The keywords the
release follows go into `store/listing/tracked-keywords.json`, by two-letter country code. The files
are in "The data" of the scripts README, the Blocked terms in "`bascripts store listing`". Permanent:
the SKU, at once, and the bundle id once a build is uploaded, so have the dev hold it against
`app.config.ts` letter by letter. A record deleted to start over [gives up its
name](https://developer.apple.com/help/app-store-connect/create-an-app-record/remove-an-app/). Done
when `eas.json` and `EXPO_PUBLIC_APP_STORE_ID` hold the record's id, as [`store-data.md`](store-data.md)
says, every Locale holds its picked fields, and `pnpm listing:check` is green and a Step of the Gate.

**3. Account.** For an app that sells anything, the Paid Apps agreement, tax and banking, which
products and prices wait for. For the EU, the [trader
status](https://developer.apple.com/help/app-store-connect/manage-compliance-information/manage-european-union-digital-services-act-trader-requirements/).
Both belong to the account, so a second app often finds them done. Done when the dev says they are
active.

**4. In-app purchases.** `docs/agents/payments.md` of the app lists the products, packages and
offerings. The dev creates the products in App Store Connect, connects RevenueCat to it and fills the
offerings, by `references/store-setup.md` of the `byarcadia-app-payments` skill, and by its
`references/lifetime.md` for a Lifetime unlock. Before the dev creates one, agree on its product id
and its type: Apple [never gives an id out
twice](https://developer.apple.com/help/app-store-connect/reference/in-app-purchases-and-subscriptions/in-app-purchase-information/),
even after the product is deleted. Family Sharing is permanent too, once it is on, and so is the
bundle id when the walkthrough's build is the app's first upload. Done when the dev says that every
row of the doc exists in both places.

**5. Price.** The dev gives the base price and the numbers of the rule, and "`bascripts store
price-levels`" of the scripts README derives the rest. "The prices" in
[`store-data.md`](store-data.md) says which file holds them, and what a
subscription takes instead. Show the plan of `pnpm store:pricing` and give the command that
applies it. Done when `pnpm store:pricing --check` exits 0 for each prices file, or the dev says the
subscriptions are priced.

**6. App Privacy.** Draft the answers from what leaves the phone, not from what the app is meant to
do: every SDK in `package.json` that sends something, such as error reporting, analytics and
purchases, the app's own requests, and what the vendor says it collects. Write
`store/review/app-privacy.md`: one row per data type, with its purpose, whether it is linked to the
person, whether it is used for tracking, and the `file:line` that sends it. It has to agree with
every privacy promise, in each place that step 2 of `references/review.md` of the
`byarcadia-app-copy` skill lists: the app, its listing and its site. A promise the rows do not bear
out, or one that changes, changes in all of them. The dev enters it under App Privacy and
[publishes](https://developer.apple.com/help/app-store-connect/manage-app-information/manage-app-privacy/).
Answers can be published again, so draft now from the SDKs and the spec, mark a row whose code is not
written yet, and hold them against the code at step 13. Done when the dev has published them.
