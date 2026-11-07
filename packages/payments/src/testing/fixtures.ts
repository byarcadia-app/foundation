import type {
  CustomerInfo,
  INTRO_ELIGIBILITY_STATUS as SdkIntroEligibilityStatus,
  IntroEligibility,
  LOG_LEVEL as SdkLogLevel,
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
} from "react-native-purchases";

// The SDK's enums, typed as the SDK types them: the real ones would load its native module.
// `LOG_LEVEL` and `INTRO_ELIGIBILITY_STATUS` are whole; the others hold only the members listed.

// SAFETY: each value is the one the SDK's string enum holds.
export const LOG_LEVEL = {
  VERBOSE: "VERBOSE",
  DEBUG: "DEBUG",
  INFO: "INFO",
  WARN: "WARN",
  ERROR: "ERROR",
} as typeof SdkLogLevel;

// SAFETY: each value is the one the SDK's string enum holds.
export const PURCHASES_ERROR_CODE = {
  PURCHASE_CANCELLED_ERROR: "1",
  STORE_PROBLEM_ERROR: "2",
  PURCHASE_NOT_ALLOWED_ERROR: "3",
  PRODUCT_NOT_AVAILABLE_FOR_PURCHASE_ERROR: "5",
  NETWORK_ERROR: "10",
} as Pick<
  typeof SdkPurchasesErrorCode,
  | "PURCHASE_CANCELLED_ERROR"
  | "STORE_PROBLEM_ERROR"
  | "PURCHASE_NOT_ALLOWED_ERROR"
  | "PRODUCT_NOT_AVAILABLE_FOR_PURCHASE_ERROR"
  | "NETWORK_ERROR"
>;

export const INTRO_ELIGIBILITY_STATUS: typeof SdkIntroEligibilityStatus = {
  INTRO_ELIGIBILITY_STATUS_UNKNOWN: 0,
  INTRO_ELIGIBILITY_STATUS_INELIGIBLE: 1,
  INTRO_ELIGIBILITY_STATUS_ELIGIBLE: 2,
  INTRO_ELIGIBILITY_STATUS_NO_INTRO_OFFER_EXISTS: 3,
};

// SAFETY: each value is the one the SDK's string enum holds.
export const PACKAGE_TYPE = { ANNUAL: "ANNUAL", MONTHLY: "MONTHLY" } as Pick<
  typeof SdkPackageType,
  "ANNUAL" | "MONTHLY"
>;

// SAFETY: the value is the one the SDK's string enum holds.
const PRODUCT_CATEGORY = { SUBSCRIPTION: "SUBSCRIPTION" } as Pick<
  typeof SdkProductCategory,
  "SUBSCRIPTION"
>;

// SAFETY: the value is the one the SDK's string enum holds.
const PRODUCT_TYPE = { AUTO_RENEWABLE_SUBSCRIPTION: "AUTO_RENEWABLE_SUBSCRIPTION" } as Pick<
  typeof SdkProductType,
  "AUTO_RENEWABLE_SUBSCRIPTION"
>;

// SAFETY: react-native-purchases does not re-export its VERIFICATION_RESULT enum; this is its value.
const NOT_REQUESTED = "NOT_REQUESTED" as PurchasesEntitlementInfo["verification"];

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

/** A person who owns the `active` entitlements; none is a fresh install. */
export function customerInfo(
  active: PurchasesEntitlementInfo[] = [],
  managementURL: string | null = null,
): CustomerInfo {
  const byIdentifier = Object.fromEntries(active.map((info) => [info.identifier, info]));

  return {
    entitlements: {
      all: byIdentifier,
      active: byIdentifier,
      verification: NOT_REQUESTED,
    },
    activeSubscriptions: active.map((info) => info.productIdentifier),
    allPurchasedProductIdentifiers: active.map((info) => info.productIdentifier),
    latestExpirationDate: active[0]?.expirationDate ?? null,
    firstSeen: PURCHASED_AT,
    originalAppUserId: "$RCAnonymousID:test",
    requestDate: PURCHASED_AT,
    allExpirationDates: {},
    allPurchaseDates: {},
    originalApplicationVersion: null,
    originalPurchaseDate: null,
    managementURL,
    nonSubscriptionTransactions: [],
    subscriptionsByProductIdentifier: {},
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

interface ProductSpec {
  identifier: string;
  price: number;
  pricePerYear: number | null;
  subscriptionPeriod: string;
  introPrice?: PurchasesIntroPrice | null;
}

function storeProduct(spec: ProductSpec, offeringIdentifier: string): PurchasesStoreProduct {
  const priceString = `${spec.price.toFixed(2).replace(".", ",")} zł`;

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
    productCategory: PRODUCT_CATEGORY.SUBSCRIPTION,
    productType: PRODUCT_TYPE.AUTO_RENEWABLE_SUBSCRIPTION,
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

/** An offering of `packages`, with `annual` and `monthly` filled from them. */
export function offering(identifier: string, packages: PurchasesPackage[]): PurchasesOffering {
  const byType = (type: SdkPackageType) => packages.find((pkg) => pkg.packageType === type) ?? null;

  return {
    identifier,
    serverDescription: identifier,
    metadata: {},
    availablePackages: packages,
    lifetime: null,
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

/** The default and rescue offerings a typical app configures. */
export function standardOfferings(): PurchasesOfferings {
  return offerings(
    offering("default", [annualPackage(), monthlyPackage()]),
    offering("rescue", [rescuePackage()]),
  );
}

/** The SDK's answer to a purchase of `pkg` that leaves the person with `info`. */
export function purchaseResult(info: CustomerInfo, pkg: PurchasesPackage): MakePurchaseResult {
  return {
    productIdentifier: pkg.product.identifier,
    customerInfo: info,
    transaction: {
      transactionIdentifier: "1000000000000001",
      productIdentifier: pkg.product.identifier,
      purchaseDate: PURCHASED_AT,
      purchaseToken: null,
      originalJson: null,
      signature: null,
    },
  };
}

interface ErrorText {
  message: string;
  readableErrorCode: string;
}

const STORE_PROBLEM: ErrorText = {
  message: "There was a problem with the App Store.",
  readableErrorCode: "STORE_PROBLEM",
};

// The message and readable code the iOS SDK gives each code `PURCHASES_ERROR_CODE` holds.
const ERROR_TEXT: Partial<Record<SdkPurchasesErrorCode, ErrorText>> = {
  [PURCHASES_ERROR_CODE.PURCHASE_CANCELLED_ERROR]: {
    message: "Purchase was cancelled.",
    readableErrorCode: "PURCHASE_CANCELLED",
  },
  [PURCHASES_ERROR_CODE.STORE_PROBLEM_ERROR]: STORE_PROBLEM,
  [PURCHASES_ERROR_CODE.PURCHASE_NOT_ALLOWED_ERROR]: {
    message: "The device or user is not allowed to make the purchase.",
    readableErrorCode: "PURCHASE_NOT_ALLOWED",
  },
  [PURCHASES_ERROR_CODE.PRODUCT_NOT_AVAILABLE_FOR_PURCHASE_ERROR]: {
    message: "The product is not available for purchase.",
    readableErrorCode: "PRODUCT_NOT_AVAILABLE_FOR_PURCHASE",
  },
  [PURCHASES_ERROR_CODE.NETWORK_ERROR]: {
    message: "A network error has occurred.",
    readableErrorCode: "NETWORK_ERROR",
  },
} satisfies Record<(typeof PURCHASES_ERROR_CODE)[keyof typeof PURCHASES_ERROR_CODE], ErrorText>;

/**
 * What the SDK throws for `code`, with the message and readable code the iOS SDK gives it; a code
 * `PURCHASES_ERROR_CODE` lacks reads as a store problem. Only `PURCHASE_CANCELLED_ERROR` is a cancel.
 */
export function purchasesError(code: SdkPurchasesErrorCode): PurchasesError {
  const { message, readableErrorCode } = ERROR_TEXT[code] ?? STORE_PROBLEM;

  return {
    code,
    message,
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
