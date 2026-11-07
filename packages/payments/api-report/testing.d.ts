import Purchases$1, { CustomerInfo, INTRO_ELIGIBILITY_STATUS as INTRO_ELIGIBILITY_STATUS$1, IntroEligibility, LOG_LEVEL as LOG_LEVEL$1, MakePurchaseResult, PACKAGE_TYPE as PACKAGE_TYPE$1, PURCHASES_ERROR_CODE as PURCHASES_ERROR_CODE$1, PurchasesEntitlementInfo, PurchasesError, PurchasesIntroPrice, PurchasesOffering, PurchasesOfferings, PurchasesPackage } from "react-native-purchases";
/** The SDK calls the Package makes, and the two an app makes at its root. */
type FakePurchases = Pick<typeof Purchases$1, "configure" | "isConfigured" | "setLogLevel" | "addCustomerInfoUpdateListener" | "removeCustomerInfoUpdateListener" | "getCustomerInfo" | "getOfferings" | "purchasePackage" | "restorePurchases" | "checkTrialOrIntroductoryPriceEligibility">;
/**
 * Stands in for `react-native-purchases`' default export. A test gives a call its answer by assigning
 * the method, or through its runner's spy; `resetFakePurchases` puts every default back.
 */
declare const Purchases: FakePurchases;
/** Back to a fresh install with no listeners. Calls a test gave no answer reject and name themselves. */
export declare function resetFakePurchases(): void;
/** What the native SDK does when RevenueCat reports new customer info. */
export declare function emitCustomerInfo(info: CustomerInfo): void;
/** How many customer info listeners are registered: none once every provider has unmounted. */
export declare function listenerCount(): number;
export declare const LOG_LEVEL: typeof LOG_LEVEL$1;
export declare const PURCHASES_ERROR_CODE: Pick<typeof PURCHASES_ERROR_CODE$1, "PURCHASE_CANCELLED_ERROR" | "STORE_PROBLEM_ERROR" | "PURCHASE_NOT_ALLOWED_ERROR" | "PRODUCT_NOT_AVAILABLE_FOR_PURCHASE_ERROR" | "NETWORK_ERROR">;
export declare const INTRO_ELIGIBILITY_STATUS: typeof INTRO_ELIGIBILITY_STATUS$1;
export declare const PACKAGE_TYPE: Pick<typeof PACKAGE_TYPE$1, "ANNUAL" | "MONTHLY">;
/** The entitlement `entitlement()` grants unless given another `identifier`. */
export declare const ENTITLEMENT = "Pro";
/** An active, renewing `ENTITLEMENT` bought on the annual plan; `overrides` change any field. */
export declare function entitlement(overrides?: Partial<PurchasesEntitlementInfo>): PurchasesEntitlementInfo;
/** A person who owns the `active` entitlements; none is a fresh install. */
export declare function customerInfo(active?: PurchasesEntitlementInfo[], managementURL?: string | null): CustomerInfo;
/** A free first week, the intro price `annualPackage()` carries by default. */
export declare const freeWeek: PurchasesIntroPrice;
/** A paid intro price: a discounted first month, which is no free trial. */
export declare const discountedFirstMonth: PurchasesIntroPrice;
/** The annual plan at 99,99 zł, with a free week unless given another intro price. */
export declare function annualPackage(introPrice?: PurchasesIntroPrice | null, offeringIdentifier?: string): PurchasesPackage;
/** The monthly plan at 14,99 zł, with no intro price unless given one. */
export declare function monthlyPackage(introPrice?: PurchasesIntroPrice | null, offeringIdentifier?: string): PurchasesPackage;
/** The rescue offer: an annual plan at 69,99 zł. */
export declare function rescuePackage(offeringIdentifier?: string): PurchasesPackage;
/** An offering of `packages`, with `annual` and `monthly` filled from them. */
export declare function offering(identifier: string, packages: PurchasesPackage[]): PurchasesOffering;
/** The SDK's answer to `getOfferings`: the first offering is `current`. */
export declare function offerings(...list: PurchasesOffering[]): PurchasesOfferings;
/** The default and rescue offerings a typical app configures. */
export declare function standardOfferings(): PurchasesOfferings;
/** The SDK's answer to a purchase of `pkg` that leaves the person with `info`. */
export declare function purchaseResult(info: CustomerInfo, pkg: PurchasesPackage): MakePurchaseResult;
/**
 * What the SDK throws for `code`, with the message and readable code the iOS SDK gives it; a code
 * `PURCHASES_ERROR_CODE` lacks reads as a store problem. Only `PURCHASE_CANCELLED_ERROR` is a cancel.
 */
export declare function purchasesError(code: PURCHASES_ERROR_CODE$1): PurchasesError;
/** The store's answer for one product, keyed the way the SDK returns it. */
export declare function eligibility(productIdentifier: string, status: INTRO_ELIGIBILITY_STATUS$1): Record<string, IntroEligibility>;
export { type FakePurchases, Purchases as default };