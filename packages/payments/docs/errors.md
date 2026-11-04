# Errors

A store call that fails never throws into the app. It reaches the provider's `callbacks.onError` as
a plain `PaymentsError` object, from every hook instance that makes the call, and some codes are
also held in a hook's state.

```ts
import { errors, type PaymentsError, type PaymentsErrorCode } from "@byarcadia-app/payments";
```

## PaymentsError

```ts
interface PaymentsError {
  readonly code: PaymentsErrorCode;
  readonly message: string;
  readonly cause?: unknown;
  readonly package?: PurchasesPackage;
}
```

| field     | meaning                                                                                                                               |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `code`    | one of the [codes](#codes) below                                                                                                      |
| `message` | a fixed English sentence for logs; the person sees [Translations](translations.md) instead                                            |
| `cause`   | what the SDK threw; on an `INIT_FAILED` for an SDK the app never configured, an `Error` that says to call `Purchases.configure` first |
| `package` | the package a failed purchase tried to buy; set on `PURCHASE_FAILED` only                                                             |

## Codes

| code                       | `message`                           | when                                                                                 | also held in                                      |
| -------------------------- | ----------------------------------- | ------------------------------------------------------------------------------------ | ------------------------------------------------- |
| `INIT_FAILED`              | `Initialization failed`             | the provider mounts before the app configured RevenueCat, or `isConfigured()` throws | `usePayments().initError`, `useOfferings().error` |
| `CUSTOMER_INFO_FAILED`     | `Failed to load customer info`      | the start-up read of customer info fails, such as offline with nothing cached        | `usePayments().customerInfoError`                 |
| `PURCHASE_FAILED`          | `Purchase failed`                   | a purchase fails; a cancel is no failure                                             | `purchasePackage` resolves `false`                |
| `OFFERINGS_FAILED`         | `Failed to load offerings`          | loading the offerings fails                                                          | `useOfferings().error`                            |
| `TRIAL_ELIGIBILITY_FAILED` | `Failed to check trial eligibility` | the iOS trial eligibility check fails; the offers load, each with no trial           | none                                              |
| `RESTORE_FAILED`           | `Restore purchases failed`          | restoring purchases fails                                                            | `restorePurchases` resolves `false`               |

A minor release may add a code while the Package is 0.x, so a `switch` over `error.code` keeps a
`default` branch.

## Handle them

Decide per code whether the app reports it, shows it, or lets it pass:

- Report `PURCHASE_FAILED` and `RESTORE_FAILED` with `error.cause`, the SDK's own error.
- Show `OFFERINGS_FAILED` and `CUSTOMER_INFO_FAILED`, the reads that fail offline, rather than
  report them. `useOfferings().error` drives a retry that calls `refetch()`;
  `usePayments().customerInfoError` says the entitlement is unknown.
- Let `TRIAL_ELIGIBILITY_FAILED` pass: the offers load, each without a trial.
- `INIT_FAILED` means the app rendered the provider before it configured RevenueCat, or skipped
  `Purchases.configure` for a missing key or a Test Store key in a Release build. `refetch()` loads
  nothing then. Fix the setup in development; in a Release build, report it.

```tsx
<PaymentsProvider
  entitlementName="Pro"
  callbacks={{
    onError: (error) => {
      switch (error.code) {
        case "OFFERINGS_FAILED":
        case "CUSTOMER_INFO_FAILED":
          // The hooks' state shows these.
          break;
        case "TRIAL_ELIGIBILITY_FAILED":
          // The offers load, each with no trial.
          break;
        default:
          report(error.code, error.cause);
      }
    },
  }}>
  <Stack />
</PaymentsProvider>
```

The person sees a message from the paywall's callbacks, not from `onError`. `onPurchaseFailed` and
`onRestoreFailed` show the strings of [Translations](translations.md). `onPurchaseFailed` also runs
when the store completes a purchase that leaves the entitlement inactive, which reaches no
`onError`, and a purchase the person cancels calls neither.

## errors

`errors` builds each `PaymentsError` as the Package does, such as for a test of the app's
`onError`. Each builder takes the `cause`, and `PURCHASE_FAILED` the package too:

```ts
errors.PURCHASE_FAILED(cause, pack);
// { code: "PURCHASE_FAILED", message: "Purchase failed", cause, package: pack }

errors.OFFERINGS_FAILED(cause);
// { code: "OFFERINGS_FAILED", message: "Failed to load offerings", cause }
```
