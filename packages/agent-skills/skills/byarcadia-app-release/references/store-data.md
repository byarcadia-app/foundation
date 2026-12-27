# The App Store data

Part of the `byarcadia-app-release` skill. Read it to set up `store/` in an app and connect it to the
app's record in App Store Connect, to write a prices file, or to add a check of the store data to the
Gate.

`node_modules/@byarcadia-app/scripts/README.md`, the scripts README, holds the line of each `store`
script for `package.json`, and what each file under `store/` holds. What you change here lands through
a pull request, since the app protects `main`.

## The settings

`store/listing/listing.json` holds the brand and the Locales. You write it, with the Locales the dev
names: no command does. It needs no record, so it can come first.

## From the record

The rest of the Listing waits for the app's record in App Store Connect.

1. The dev signs the `asc` CLI in with their own App Store Connect API key.
2. `eas.json` takes the record's Apple ID as `submit.production.ios.ascAppId`.
3. The `store` scripts go into `package.json`.
4. `pnpm store:listing --pull` writes the Listing's fields from the record.

Done when the first pull is committed.

## The prices

| the app sells                      | file                                                             |
| ---------------------------------- | ---------------------------------------------------------------- |
| a Lifetime unlock                  | `store/pricing/prices.json`                                      |
| the same unlock cheaper, as rescue | `store/pricing/offer.json` too                                   |
| a subscription                     | none: `bascripts store pricing` prices an app or in-app purchase |

- `prices.json` holds the dev's prices. For a Lifetime unlock it names the product's App Store Connect
  id as `inAppPurchase`, so the prices are the product's and the app stays free. They replace the price
  the dev typed there.
- `offer.json` names the cheaper product's id as `inAppPurchase`, and `fullPrice` with the `file` of
  the full price and the `minimumDiscount` the offer keeps under it. The scripts README holds the
  `pricing:check` that checks both files.
- The dev sets the price of each subscription in App Store Connect, the rescue plan's under the annual
  one's.

## The checks in the Gate

Each offline check joins `gate.steps` of `.ai/agentic.config.json` once what it reads exists:

| check           | joins with                                                           |
| --------------- | -------------------------------------------------------------------- |
| `listing:check` | the first pull                                                       |
| `pricing:check` | the first prices file                                                |
| `shots:check`   | the images `byarcadia-app-store-shots` makes, once the screens stand |

Done when each Step that joined is green in `pnpm check`.
