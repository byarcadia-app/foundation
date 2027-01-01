# The App Store data

Part of the `byarcadia-app-release` skill. Read it to set up `store/` in an app and connect it to the
app's record in App Store Connect, to write a prices file, or to add a check of the store data to the
Gate.

`node_modules/@byarcadia-app/scripts/README.md`, the scripts README, holds the line of each `store`
script for `package.json`, and what each file under `store/` holds. What you change here lands through
a pull request, since the app protects `main`.

## The brand and the Locales

`store/listing/listing.json` holds the brand and the Locales. You write it, with the Locales the dev
names: no command does. It needs no record, so it can come first.

## From the record

The rest of the Listing waits for the app's record in App Store Connect.

1. The dev signs the `asc` CLI in with their own App Store Connect API key.
2. `eas.json` takes the record's Apple ID as `submit.production.ios.ascAppId`, and the dev types the
   same digits as `EXPO_PUBLIC_APP_STORE_ID` into `.env.local` and the development, preview and
   production environments of EAS. Settings passes it to
   `HelpSection` as `appStoreId`, which shows no Rate and no Share without it. An app whose
   `src/config/env.ts` reads no such key takes it first, as
   [the Starter's](https://github.com/byarcadia-app/foundation/blob/main/starter/src/config/env.ts) does.
3. The `store` scripts go into `package.json`.
4. `pnpm store:listing --pull` writes the Listing's fields from the record.

## The prices

| the app sells                              | file                                                   |
| ------------------------------------------ | ------------------------------------------------------ |
| itself at a price, or a Lifetime unlock    | `store/pricing/prices.json`                            |
| the same unlock cheaper, as a rescue offer | `store/pricing/offer.json` too                         |
| a subscription                             | none: `bascripts store pricing` prices no subscription |

- `prices.json` holds the dev's prices. For a Lifetime unlock it names the product's App Store Connect
  id as `inAppPurchase`, so the prices are the product's and the app stays free. They replace the price
  the dev typed there. For an app sold at a price of its own the file names no product.
- `offer.json` names the cheaper product's id as `inAppPurchase`, and `fullPrice` with the `file` of
  the full price and the `minimumDiscount` the offer keeps under it. The scripts README holds the
  `pricing:check` that checks both files.
- The dev sets the price of each subscription in App Store Connect, the rescue plan's under the annual
  one's.

## The checks in the Gate

Each offline check joins `gate.steps` of `.ai/agentic.config.json` once what it reads exists:

| check           | joins with                                                           |
| --------------- | -------------------------------------------------------------------- |
| `listing:check` | the keywords, step 3 of the release: a pull leaves it red            |
| `pricing:check` | the first prices file                                                |
| `shots:check`   | the images `byarcadia-app-store-shots` makes, once the screens stand |

`listing:check` also needs `blocked-terms.txt` and `tracked-keywords.json` in `store/listing/`, which
you write, and in every folder the Locales of `listing.json` and no other.

Done when each Step that joined is green in `pnpm check`.
