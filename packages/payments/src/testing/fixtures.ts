import type {
  CustomerInfo,
  INTRO_ELIGIBILITY_STATUS as SdkIntroEligibilityStatus,
  IntroEligibility,
  MakePurchaseResult,
  PACKAGE_TYPE as SdkPackageType,
  PRODUCT_CATEGORY as SdkProductCategory,
  PRODUCT_TYPE as SdkProductType,
  PURCHASES_ERROR_CODE as SdkPurchasesErrorCode,
  PurchasesEntitlementInfo,
  PurchasesError,
  PurchasesIntroPrice,
  PurchasesOffering,
  PurchasesOfferings,
  PurchasesPackage,
  PurchasesStoreProduct,
  PurchasesStoreTransaction,
  PurchasesSubscriptionInfo,
} from "react-native-purchases";

// The SDK's enums, typed as the SDK types them: the real ones would load its native module.
// `INTRO_ELIGIBILITY_STATUS` is whole; the others hold only the members listed.

/** The plain value an enum member holds: `"1"` for a string member, `0` for a numeric one. */
type MemberValue<Member> = Member extends string
  ? `${Member}`
  : `${Member & number}` extends `${infer Value extends number}`
    ? Value
    : never;

/**
 * Types each plain value as the SDK's enum member it holds, the enum taken from the declared type:
 * the type check compares each value with its member's.
 */
function sdkEnum<Members extends Record<string, string | number>>(
  values: NoInfer<{ [Key in keyof Members]: MemberValue<Members[Key]> }>,
): Members;
// SAFETY: the signature above holds each value to its member's; this body hands it back as is.
function sdkEnum(values: Record<string, string | number>): Record<string, string | number> {
  return values;
}

export const PURCHASES_ERROR_CODE: Pick<
  typeof SdkPurchasesErrorCode,
  | "PURCHASE_CANCELLED_ERROR"
  | "STORE_PROBLEM_ERROR"
  | "PRODUCT_NOT_AVAILABLE_FOR_PURCHASE_ERROR"
  | "NETWORK_ERROR"
  | "PAYMENT_PENDING_ERROR"
  | "OFFLINE_CONNECTION_ERROR"
> = sdkEnum({
  PURCHASE_CANCELLED_ERROR: "1",
  STORE_PROBLEM_ERROR: "2",
  PRODUCT_NOT_AVAILABLE_FOR_PURCHASE_ERROR: "5",
  NETWORK_ERROR: "10",
  PAYMENT_PENDING_ERROR: "20",
  OFFLINE_CONNECTION_ERROR: "35",
});

export const INTRO_ELIGIBILITY_STATUS: typeof SdkIntroEligibilityStatus = sdkEnum({
  INTRO_ELIGIBILITY_STATUS_UNKNOWN: 0,
  INTRO_ELIGIBILITY_STATUS_INELIGIBLE: 1,
  INTRO_ELIGIBILITY_STATUS_ELIGIBLE: 2,
  INTRO_ELIGIBILITY_STATUS_NO_INTRO_OFFER_EXISTS: 3,
});

export const PACKAGE_TYPE: Pick<typeof SdkPackageType, "ANNUAL" | "MONTHLY" | "LIFETIME"> = sdkEnum(
  {
    ANNUAL: "ANNUAL",
    MONTHLY: "MONTHLY",
    LIFETIME: "LIFETIME",
  },
);

const PRODUCT_CATEGORY: Pick<typeof SdkProductCategory, "SUBSCRIPTION" | "NON_SUBSCRIPTION"> =
  sdkEnum({
    SUBSCRIPTION: "SUBSCRIPTION",
    NON_SUBSCRIPTION: "NON_SUBSCRIPTION",
  });

const PRODUCT_TYPE: Pick<typeof SdkProductType, "AUTO_RENEWABLE_SUBSCRIPTION" | "NON_CONSUMABLE"> =
  sdkEnum({
    AUTO_RENEWABLE_SUBSCRIPTION: "AUTO_RENEWABLE_SUBSCRIPTION",
    NON_CONSUMABLE: "NON_CONSUMABLE",
  });

// react-native-purchases does not re-export its VERIFICATION_RESULT enum: one of its values.
const { NOT_REQUESTED }: { NOT_REQUESTED: PurchasesEntitlementInfo["verification"] } = sdkEnum({
  NOT_REQUESTED: "NOT_REQUESTED",
});

const PURCHASED_AT = "2026-09-01T10:00:00.000Z";
const EXPIRES_AT = "2026-10-01T10:00:00.000Z";

/** The entitlement `entitlement()` grants unless given another `identifier`. */
export const ENTITLEMENT = "Pro";

/** An active, renewing `ENTITLEMENT` bought on the annual plan; `overrides` change any field. */
export function entitlement(
  overrides: Partial<PurchasesEntitlementInfo> = {},
): PurchasesEntitlementInfo {
  return {
    identifier: ENTITLEMENT,
    isActive: true,
    willRenew: true,
    periodType: "NORMAL",
    latestPurchaseDate: PURCHASED_AT,
    latestPurchaseDateMillis: Date.parse(PURCHASED_AT),
    originalPurchaseDate: PURCHASED_AT,
    originalPurchaseDateMillis: Date.parse(PURCHASED_AT),
    expirationDate: EXPIRES_AT,
    expirationDateMillis: Date.parse(EXPIRES_AT),
    store: "TEST_STORE",
    productIdentifier: "annual",
    productPlanIdentifier: null,
    isSandbox: true,
    unsubscribeDetectedAt: null,
    unsubscribeDetectedAtMillis: null,
    billingIssueDetectedAt: null,
    billingIssueDetectedAtMillis: null,
    ownershipType: "PURCHASED",
    verification: NOT_REQUESTED,
    ...overrides,
  };
}

function storeTransaction(
  productIdentifier: string,
  purchaseDate = PURCHASED_AT,
): PurchasesStoreTransaction {
  return {
    transactionIdentifier: "1000000000000001",
    productIdentifier,
    purchaseDate,
    purchaseToken: null,
    originalJson: null,
    signature: null,
  };
}

type PeriodType = PurchasesSubscriptionInfo["periodType"];

const SPECIAL_PERIODS: readonly PeriodType[] = ["TRIAL", "INTRO", "PREPAID"];

/** The subscription that grants the entitlement `info`. */
function subscription(info: PurchasesEntitlementInfo): PurchasesSubscriptionInfo {
  return {
    productIdentifier: info.productIdentifier,
    purchaseDate: info.latestPurchaseDate,
    originalPurchaseDate: info.originalPurchaseDate,
    expiresDate: info.expirationDate,
    store: info.store,
    unsubscribeDetectedAt: info.unsubscribeDetectedAt,
    isSandbox: info.isSandbox,
    billingIssuesDetectedAt: info.billingIssueDetectedAt,
    gracePeriodExpiresDate: null,
    ownershipType: info.ownershipType,
    periodType: SPECIAL_PERIODS.find((type) => type === info.periodType) ?? "NORMAL",
    refundedAt: null,
    storeTransactionId: null,
    isActive: info.isActive,
    willRenew: info.willRenew,
    autoResumeDate: null,
    displayName: null,
    managementURL: null,
    productPlanIdentifier: info.productPlanIdentifier,
  };
}

/** An active `ENTITLEMENT` with no end date, bought as a Lifetime unlock. */
export const lifetimeEntitlement: PurchasesEntitlementInfo = entitlement({
  willRenew: false,
  expirationDate: null,
  expirationDateMillis: null,
  productIdentifier: "lifetime",
});

/**
 * A person who owns the `active` entitlements; none is a fresh install. One with no end date is a
 * Lifetime unlock: its product is a purchase that is no subscription. Each product carries the
 * purchase dates of its entitlement.
 */
export function customerInfo(
  active: PurchasesEntitlementInfo[] = [],
  managementURL: string | null = null,
): CustomerInfo {
  const byIdentifier = Object.fromEntries(active.map((info) => [info.identifier, info]));
  const subscriptions = active.filter((info) => info.expirationDate !== null);
  const unlocks = active.filter((info) => info.expirationDate === null);

  return {
    entitlements: {
      all: byIdentifier,
      active: byIdentifier,
      verification: NOT_REQUESTED,
    },
    activeSubscriptions: subscriptions.map((info) => info.productIdentifier),
    allPurchasedProductIdentifiers: active.map((info) => info.productIdentifier),
    latestExpirationDate: subscriptions[0]?.expirationDate ?? null,
    firstSeen: PURCHASED_AT,
    originalAppUserId: "$RCAnonymousID:test",
    requestDate: PURCHASED_AT,
    allExpirationDates: {},
    allPurchaseDates: Object.fromEntries(
      active.map((info) => [info.productIdentifier, info.latestPurchaseDate]),
    ),
    originalApplicationVersion: null,
    originalPurchaseDate: null,
    managementURL,
    nonSubscriptionTransactions: unlocks.map((info) =>
      storeTransaction(info.productIdentifier, info.latestPurchaseDate),
    ),
    subscriptionsByProductIdentifier: Object.fromEntries(
      subscriptions.map((info) => [info.productIdentifier, subscription(info)]),
    ),
  };
}

/** A free first week, the intro price `annualPackage()` carries by default. */
export const freeWeek: PurchasesIntroPrice = {
  price: 0,
  priceString: "0,00 zł",
  cycles: 1,
  period: "P1W",
  periodUnit: "WEEK",
  periodNumberOfUnits: 1,
};

/** A paid intro price: a discounted first month, which is no free trial. */
export const discountedFirstMonth: PurchasesIntroPrice = {
  price: 4.99,
  priceString: "4,99 zł",
  cycles: 1,
  period: "P1M",
  periodUnit: "MONTH",
  periodNumberOfUnits: 1,
};

/** A subscription has a `subscriptionPeriod`; a Lifetime unlock has none, and no price per period. */
type ProductSpec = {
  identifier: string;
  price: number;
  pricePerYear: number | null;
  subscriptionPeriod: string | null;
  introPrice?: PurchasesIntroPrice | null;
};

function storeProduct(spec: ProductSpec, offeringIdentifier: string): PurchasesStoreProduct {
  const priceString = `${spec.price.toFixed(2).replace(".", ",")} zł`;
  const isSubscription = spec.subscriptionPeriod !== null;

  return {
    identifier: spec.identifier,
    description: spec.identifier,
    title: spec.identifier,
    price: spec.price,
    priceString,
    pricePerWeek: null,
    pricePerMonth: null,
    pricePerYear: spec.pricePerYear,
    pricePerWeekString: null,
    pricePerMonthString: null,
    pricePerYearString: null,
    currencyCode: "PLN",
    introPrice: spec.introPrice ?? null,
    discounts: null,
    productCategory: isSubscription
      ? PRODUCT_CATEGORY.SUBSCRIPTION
      : PRODUCT_CATEGORY.NON_SUBSCRIPTION,
    productType: isSubscription
      ? PRODUCT_TYPE.AUTO_RENEWABLE_SUBSCRIPTION
      : PRODUCT_TYPE.NON_CONSUMABLE,
    subscriptionPeriod: spec.subscriptionPeriod,
    defaultOption: null,
    subscriptionOptions: null,
    presentedOfferingIdentifier: offeringIdentifier,
    presentedOfferingContext: {
      offeringIdentifier,
      placementIdentifier: null,
      targetingContext: null,
    },
    installmentsInfo: null,
  };
}

function purchasesPackage(
  packageType: SdkPackageType,
  spec: ProductSpec,
  offeringIdentifier: string,
): PurchasesPackage {
  return {
    identifier: `$rc_${packageType.toLowerCase()}`,
    packageType,
    product: storeProduct(spec, offeringIdentifier),
    offeringIdentifier,
    presentedOfferingContext: {
      offeringIdentifier,
      placementIdentifier: null,
      targetingContext: null,
    },
    webCheckoutUrl: null,
  };
}

/** The annual plan at 99,99 zł, with a free week unless given another intro price. */
export function annualPackage(
  introPrice: PurchasesIntroPrice | null = freeWeek,
  offeringIdentifier = "default",
): PurchasesPackage {
  return purchasesPackage(
    PACKAGE_TYPE.ANNUAL,
    {
      identifier: "annual",
      price: 99.99,
      pricePerYear: 99.99,
      subscriptionPeriod: "P1Y",
      introPrice,
    },
    offeringIdentifier,
  );
}

/** The monthly plan at 14,99 zł, with no intro price unless given one. */
export function monthlyPackage(
  introPrice: PurchasesIntroPrice | null = null,
  offeringIdentifier = "default",
): PurchasesPackage {
  return purchasesPackage(
    PACKAGE_TYPE.MONTHLY,
    {
      identifier: "monthly",
      price: 14.99,
      pricePerYear: 179.88,
      subscriptionPeriod: "P1M",
      introPrice,
    },
    offeringIdentifier,
  );
}

/** The rescue offer: an annual plan at 69,99 zł. */
export function rescuePackage(offeringIdentifier = "rescue"): PurchasesPackage {
  return purchasesPackage(
    PACKAGE_TYPE.ANNUAL,
    { identifier: "rescue_annual", price: 69.99, pricePerYear: 69.99, subscriptionPeriod: "P1Y" },
    offeringIdentifier,
  );
}

/** The Lifetime unlock at 299,99 zł: a Non-Consumable product. */
export function lifetimePackage(offeringIdentifier = "default"): PurchasesPackage {
  return purchasesPackage(
    PACKAGE_TYPE.LIFETIME,
    { identifier: "lifetime", price: 299.99, pricePerYear: null, subscriptionPeriod: null },
    offeringIdentifier,
  );
}

/** The rescue Lifetime unlock at 199,99 zł. */
export function rescueLifetimePackage(offeringIdentifier = "rescue"): PurchasesPackage {
  return purchasesPackage(
    PACKAGE_TYPE.LIFETIME,
    { identifier: "rescue_lifetime", price: 199.99, pricePerYear: null, subscriptionPeriod: null },
    offeringIdentifier,
  );
}

/** An offering of `packages`, with `annual`, `monthly` and `lifetime` filled from them. */
export function offering(identifier: string, packages: PurchasesPackage[]): PurchasesOffering {
  const byType = (type: SdkPackageType) => packages.find((pkg) => pkg.packageType === type) ?? null;

  return {
    identifier,
    serverDescription: identifier,
    metadata: {},
    availablePackages: packages,
    lifetime: byType(PACKAGE_TYPE.LIFETIME),
    annual: byType(PACKAGE_TYPE.ANNUAL),
    sixMonth: null,
    threeMonth: null,
    twoMonth: null,
    monthly: byType(PACKAGE_TYPE.MONTHLY),
    weekly: null,
    webCheckoutUrl: null,
  };
}

/** The SDK's answer to `getOfferings`: the first offering is `current`. */
export function offerings(...list: PurchasesOffering[]): PurchasesOfferings {
  return {
    all: Object.fromEntries(list.map((item) => [item.identifier, item])),
    current: list[0] ?? null,
  };
}

/** The Lifetime unlocks `standardOfferings` adds to its offerings. */
type LifetimePackages = {
  /** Goes in the default offering, as `lifetimePackage()` does. */
  lifetime?: PurchasesPackage;
  /** Goes in the rescue offering, as `rescueLifetimePackage()` does. */
  rescueLifetime?: PurchasesPackage;
};

/** The default and rescue offerings a typical app configures, each with its Lifetime unlock when given one. */
export function standardOfferings({
  lifetime,
  rescueLifetime,
}: LifetimePackages = {}): PurchasesOfferings {
  return offerings(
    offering("default", [annualPackage(), monthlyPackage(), ...(lifetime ? [lifetime] : [])]),
    offering("rescue", [rescuePackage(), ...(rescueLifetime ? [rescueLifetime] : [])]),
  );
}

/** The SDK's answer to a purchase of `pkg` that leaves the person with `info`. */
export function purchaseResult(info: CustomerInfo, pkg: PurchasesPackage): MakePurchaseResult {
  return {
    productIdentifier: pkg.product.identifier,
    customerInfo: info,
    transaction: storeTransaction(pkg.product.identifier),
  };
}

/** What the SDK throws for `code`. Only `PURCHASE_CANCELLED_ERROR` is a cancel. */
export function purchasesError(code: SdkPurchasesErrorCode): PurchasesError {
  const readableErrorCode = `PURCHASES_ERROR_${code}`;

  return {
    code,
    message: `The SDK failed with code ${code}.`,
    readableErrorCode,
    userInfo: { readableErrorCode },
    underlyingErrorMessage: "",
    userCancelled: code === PURCHASES_ERROR_CODE.PURCHASE_CANCELLED_ERROR,
  };
}

/** The store's answer for one product, keyed the way the SDK returns it. */
export function eligibility(
  productIdentifier: string,
  status: SdkIntroEligibilityStatus,
): Record<string, IntroEligibility> {
  return { [productIdentifier]: { status, description: "" } };
}
