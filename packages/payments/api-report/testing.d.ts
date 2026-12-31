import { CustomerInfo, INTRO_ELIGIBILITY_STATUS as INTRO_ELIGIBILITY_STATUS$1, IntroEligibility, MakePurchaseResult, PACKAGE_TYPE as PACKAGE_TYPE$1, PURCHASES_ERROR_CODE as PURCHASES_ERROR_CODE$1, PurchasesEntitlementInfo, PurchasesError, PurchasesIntroPrice, PurchasesOffering, PurchasesOfferings, PurchasesPackage } from "react-native-purchases";
import { n as PaymentsPurchases } from "./config-9793f31f.js";
/** A `PaymentsPurchases` of one test, with the two things only a test does: emit and count listeners. */
type FakePurchases = PaymentsPurchases & {
  /** What the native SDK does when RevenueCat reports new customer info: reaches this instance's listeners. */
  emitCustomerInfo: (info: CustomerInfo) => void;
  /** How many customer info listeners this instance holds: none once every provider has unmounted. */
  listenerCount: () => number;
};
/** What a fake starts with; each field has a default that models a fresh install. */
type FakePurchasesState = {
  /** What `getCustomerInfo` resolves. Default: a person who owns nothing. */
  customerInfo?: CustomerInfo;
  /** What `isConfigured` resolves. Default: `true`. */
  isConfigured?: boolean;
  /** What `getOfferings` resolves. Default: it rejects, naming itself, until the test assigns an answer. */
  offerings?: PurchasesOfferings;
};
/**
 * A fresh stand-in for the instance an app hands `PaymentsProvider`, with its own listeners. A test
 * gives a call its answer by assigning the method, or through its runner's spy; a call it gave no
 * answer rejects and names itself.
 */
export declare function createFakePurchases(state?: FakePurchasesState): FakePurchases;
export declare const PURCHASES_ERROR_CODE: Pick<typeof PURCHASES_ERROR_CODE$1, "PURCHASE_CANCELLED_ERROR" | "STORE_PROBLEM_ERROR" | "PRODUCT_NOT_AVAILABLE_FOR_PURCHASE_ERROR" | "NETWORK_ERROR" | "PAYMENT_PENDING_ERROR" | "OFFLINE_CONNECTION_ERROR">;
export declare const INTRO_ELIGIBILITY_STATUS: typeof INTRO_ELIGIBILITY_STATUS$1;
export declare const PACKAGE_TYPE: Pick<typeof PACKAGE_TYPE$1, "ANNUAL" | "MONTHLY" | "LIFETIME">;
/** The entitlement `entitlement()` grants unless given another `identifier`. */
export declare const ENTITLEMENT = "Pro";
/** An active, renewing `ENTITLEMENT` bought on the annual plan; `overrides` change any field. */
export declare function entitlement(overrides?: Partial<PurchasesEntitlementInfo>): PurchasesEntitlementInfo;
/** An active `ENTITLEMENT` with no end date, bought as a Lifetime unlock. */
export declare const lifetimeEntitlement: PurchasesEntitlementInfo;
/**
 * A person who owns the `active` entitlements; none is a fresh install. One with no end date is a
 * Lifetime unlock: its product is a purchase that is no subscription. Each product carries the
 * purchase dates of its entitlement.
 */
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
/** The Lifetime unlock at 299,99 zł: a Non-Consumable product. */
export declare function lifetimePackage(offeringIdentifier?: string): PurchasesPackage;
/** The rescue Lifetime unlock at 199,99 zł. */
export declare function rescueLifetimePackage(offeringIdentifier?: string): PurchasesPackage;
/** An offering of `packages`, with `annual`, `monthly` and `lifetime` filled from them. */
export declare function offering(identifier: string, packages: PurchasesPackage[]): PurchasesOffering;
/** The SDK's answer to `getOfferings`: the first offering is `current`. */
export declare function offerings(...list: PurchasesOffering[]): PurchasesOfferings;
/** The Lifetime unlocks `standardOfferings` adds to its offerings. */
type LifetimePackages = {
  /** Goes in the default offering, as `lifetimePackage()` does. */
  lifetime?: PurchasesPackage;
  /** Goes in the rescue offering, as `rescueLifetimePackage()` does. */
  rescueLifetime?: PurchasesPackage;
};
/** The default and rescue offerings a typical app configures, each with its Lifetime unlock when given one. */
export declare function standardOfferings({ lifetime, rescueLifetime }?: LifetimePackages): PurchasesOfferings;
/** The SDK's answer to a purchase of `pkg` that leaves the person with `info`. */
export declare function purchaseResult(info: CustomerInfo, pkg: PurchasesPackage): MakePurchaseResult;
/** What the SDK throws for `code`. Only `PURCHASE_CANCELLED_ERROR` is a cancel. */
export declare function purchasesError(code: PURCHASES_ERROR_CODE$1): PurchasesError;
/** The store's answer for one product, keyed the way the SDK returns it. */
export declare function eligibility(productIdentifier: string, status: INTRO_ELIGIBILITY_STATUS$1): Record<string, IntroEligibility>;
export type { FakePurchases, FakePurchasesState };