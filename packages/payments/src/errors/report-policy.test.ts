import { describe, expect, it } from "vite-plus/test";

import { PURCHASES_ERROR_CODE, purchasesError } from "#src/testing/index.ts";

import { shouldReportPaymentsError } from "./report-policy.ts";

const configured = { isConfigured: true };
const offline = purchasesError(PURCHASES_ERROR_CODE.NETWORK_ERROR);
const storeProblem = purchasesError(PURCHASES_ERROR_CODE.STORE_PROBLEM_ERROR);

describe("shouldReportPaymentsError", () => {
  it("reports a purchase and a restore the store failed, whatever the cause", () => {
    expect(shouldReportPaymentsError(offline, { operation: "purchase", ...configured })).toBe(true);
    expect(shouldReportPaymentsError(offline, { operation: "restore", ...configured })).toBe(true);
  });

  it("lets a read that failed offline pass: the app shows it", () => {
    for (const operation of ["offerings", "customerInfo"] as const) {
      expect(shouldReportPaymentsError(offline, { operation, ...configured })).toBe(false);
      expect(
        shouldReportPaymentsError(purchasesError(PURCHASES_ERROR_CODE.OFFLINE_CONNECTION_ERROR), {
          operation,
          ...configured,
        }),
      ).toBe(false);
    }
  });

  it("reports a read that failed for any other reason, such as a revoked key", () => {
    expect(shouldReportPaymentsError(storeProblem, { operation: "offerings", ...configured })).toBe(
      true,
    );
    expect(
      shouldReportPaymentsError(new Error("no code"), { operation: "customerInfo", ...configured }),
    ).toBe(true);
  });

  it("reports a failed start only once the app configured RevenueCat", () => {
    expect(shouldReportPaymentsError(storeProblem, { operation: "init", ...configured })).toBe(
      true,
    );
    expect(
      shouldReportPaymentsError(storeProblem, { operation: "init", isConfigured: false }),
    ).toBe(false);
  });

  it("lets a failed trial check pass: the offers load without a trial", () => {
    expect(
      shouldReportPaymentsError(storeProblem, { operation: "trialEligibility", ...configured }),
    ).toBe(false);
  });

  it("reports a throw from the app's own callback", () => {
    for (const operation of ["customerInfoUpdated", "purchaseApproved", "trackEvent"] as const) {
      expect(shouldReportPaymentsError(new Error("bug"), { operation, ...configured })).toBe(true);
    }
  });
});
