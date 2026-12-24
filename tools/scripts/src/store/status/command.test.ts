// Holds `command.ts` to an `asc` answered by hand: the report `asc validate` prints, the version's
// localizations and each one's placements.

import { join } from "node:path";

import { afterEach, describe, expect, it, vi } from "vite-plus/test";

import { keptListing, removeTemporary, temporaryDirectory } from "#test/store/example-app.ts";
import { exited, fakeAsc, flagOf, inProcess, typing } from "#test/store/test-tools.ts";

import { main } from "./command.ts";

afterEach(() => {
  removeTemporary();
  vi.unstubAllEnvs();
});

const APP = "1000000001";
const LOCALES = ["en-US", "en-GB", "de-DE", "pl"];
const GROUP = "IPHONE_69";
const exactly = (width: number, height: number) => ({
  minWidth: width,
  maxWidth: width,
  minHeight: height,
  maxHeight: height,
});
const refData = {
  data: [
    {
      attributes: {
        imageSpecs: [
          {
            specId: "s69",
            dimensions: exactly(1320, 2868),
            compatiblePlacementTypes: ["APP_SCREENSHOT"],
          },
        ],
        placementTypes: [
          {
            placementTypeId: "APP_SCREENSHOT",
            acceptsAssetCategories: ["APP_SCREENSHOTS_AND_PREVIEWS"],
            specMappings: [{ placementGroupId: GROUP, specs: ["s69"] }],
          },
        ],
      },
    },
  ],
};
const released = {
  id: "v0",
  attributes: { versionString: "0.9.0", appVersionState: "READY_FOR_DISTRIBUTION" },
};
const versions = (state = "PREPARE_FOR_SUBMISSION", first = false) => ({
  data: [
    { id: "v1", attributes: { versionString: "1.0.0", appVersionState: state } },
    ...(first ? [] : [released]),
  ],
});

type Check = {
  id: string;
  severity: "error" | "warning" | "info";
  message: string;
  locale?: string;
  field?: string;
};
/** What `asc validate` adds to every report. */
const PRIVACY: Check = {
  id: "privacy.publish_state.unverified",
  severity: "info",
  message: "App Privacy publish state is not verifiable via the public App Store Connect API",
};

type Store = {
  checks?: Check[];
  locales?: string[];
  /** The locales with no 6.9" screenshot placed. */
  bare?: string[];
  listing?: string;
  state?: string;
  /** Whether the app has no version but the editable one. */
  first?: boolean;
};

/** `bascripts store status` over the store given, its Listing Example's unless another is. */
async function status(
  args: string[] = [],
  { checks = [], locales = LOCALES, bare = [], listing = keptListing(), state, first }: Store = {},
) {
  const { asc, calls } = fakeAsc((call, { args: sent }) => {
    if (call.startsWith("versions list ")) {
      return versions(state, first);
    }
    if (call.startsWith("validate ")) {
      const report = { checks: [...checks, PRIVACY] };
      // asc exits 1 on an error it found, and still prints its report.
      return checks.some((check) => check.severity === "error")
        ? exited(1, JSON.stringify(report), "Error: validate: found blocking issue(s)")
        : report;
    }
    if (call.startsWith("localizations list ")) {
      return { data: locales.map((locale) => ({ id: `loc-${locale}`, attributes: { locale } })) };
    }
    if (call.startsWith("asset-library specs ")) {
      return refData;
    }
    if (call.startsWith("localizations placements list ")) {
      const id = flagOf(sent, "--localization-id") ?? "";
      if (bare.includes(id.replace("loc-", ""))) {
        return { data: [] };
      }
      return {
        data: [
          {
            id: `placed-${id}`,
            attributes: { placementType: "APP_SCREENSHOT", placementGroup: GROUP },
            relationships: { image: { data: { type: "appImages", id: "image-1" } } },
          },
        ],
        included: [{ type: "appImages", id: "image-1", attributes: { fileName: "01-lock.png" } }],
      };
    }
    return undefined;
  });
  const run = await inProcess("store status", () =>
    main(
      [...args, "--app", APP, "--listing", listing],
      { asc, terminal: typing() },
      temporaryDirectory(),
    ),
  );
  return { ...run, calls };
}

const BY_HAND = "store status — check by hand, asc cannot read these:";

describe("store status", () => {
  it("exits 0 when nothing asc reads is missing, and still lists what to check by hand", async () => {
    const run = await status();

    expect(run.stderr).toBe("");
    expect(run.status).toBe(0);
    expect(run.stdout).toContain("nothing asc reads is missing from 1.0.0");
    expect(run.stdout).toContain(BY_HAND);
    expect(run.stdout).toContain(`https://appstoreconnect.apple.com/apps/${APP}/appPrivacy`);
    expect(run.stdout).toContain("agreements");
    expect(run.stdout).toContain("iPad screenshots");
    expect(run.stdout).not.toContain("publish state is not verifiable");
  });

  it("lists each error of asc validate and exits 1", async () => {
    const run = await status([], {
      checks: [
        {
          id: "build.required.missing",
          severity: "error",
          message: "no build attached to app store version",
        },
        {
          id: "metadata.required.description",
          severity: "error",
          locale: "de-DE",
          field: "description",
          message: "description is required",
        },
        {
          id: "age_rating.missing_field",
          severity: "error",
          field: "gambling",
          message: "age rating field is missing",
        },
      ],
    });

    expect(run.status).toBe(1);
    expect(run.stdout).toContain(
      [
        "store status — App Store Connect's 1.0.0 still misses:",
        "  no build attached to app store version",
        "  de-DE · description — description is required",
        "  gambling — age rating field is missing",
      ].join("\n"),
    );
    expect(run.stderr).toContain("store status — 3 item(s) missing from 1.0.0");
  });

  it("counts a warning App Review does not pass an app without, and no other", async () => {
    const run = await status([], {
      checks: [
        {
          id: "metadata.recommended.privacy_policy_url",
          severity: "warning",
          locale: "pl",
          field: "privacyPolicyUrl",
          message: "privacy policy URL is empty",
        },
        {
          id: "metadata.required.whats_new",
          severity: "warning",
          locale: "pl",
          field: "whatsNew",
          message: "what's new is empty",
        },
        {
          id: "iap.review_readiness.needs_attention",
          severity: "warning",
          field: "state",
          message: 'IAP "Lifetime" (com.example.lifetime) is MISSING_METADATA',
        },
        {
          id: "subscriptions.diagnostics.pricing_missing",
          severity: "warning",
          message: "Subscription has no price",
        },
        {
          id: "content.placeholder_text",
          severity: "warning",
          message: "looks like a placeholder",
        },
      ],
    });

    expect(run.status).toBe(1);
    expect(run.stderr).toContain("4 item(s) missing");
    expect(run.stdout).toContain("pl · privacyPolicyUrl — privacy policy URL is empty");
    expect(run.stdout).toContain("pl · whatsNew — what's new is empty");
    expect(run.stdout).toContain("is MISSING_METADATA");
    expect(run.stdout).toContain("Subscription has no price");
    expect(run.stdout).not.toContain("placeholder");
    expect(run.stdout).toContain(
      `1 warning(s) of asc are not counted: asc validate --app ${APP} --version-id v1`,
    );
  });

  it("counts a subscription's Terms of Use link and a privacy policy address that is no URL", async () => {
    const run = await status([], {
      checks: [
        {
          id: "legal.subscription.terms_of_use_link",
          severity: "warning",
          locale: "pl",
          field: "description",
          message: "description is missing a Terms of Use / EULA link for subscription review",
        },
        {
          id: "legal.format.privacy_policy_url",
          severity: "warning",
          locale: "pl",
          field: "privacyPolicyUrl",
          message: "privacy policy URL is not a valid HTTP/HTTPS URL",
        },
      ],
    });

    expect(run.status).toBe(1);
    expect(run.stderr).toContain("2 item(s) missing");
  });

  it("misses no \"what's new\" on an app's first release, whatever its number", async () => {
    const run = await status([], {
      first: true,
      checks: [
        {
          id: "metadata.required.whats_new",
          severity: "warning",
          locale: "pl",
          field: "whatsNew",
          message: "what's new is empty",
        },
      ],
    });

    expect(run.status).toBe(0);
    expect(run.stdout).not.toContain("what's new is empty");
  });

  it("misses nothing on a complete version that already waits for review", async () => {
    const run = await status([], {
      state: "WAITING_FOR_REVIEW",
      checks: [
        {
          id: "version.state.editable",
          severity: "error",
          field: "appVersionState",
          message: 'version is in non-editable state "WAITING_FOR_REVIEW"',
        },
      ],
    });

    expect(run.stderr).toBe("");
    expect(run.status).toBe(0);
  });

  it("lists what asc could not verify, and a purchase waiting to be submitted, as by hand", async () => {
    const run = await status([], {
      checks: [
        {
          id: "pricing.schedule.unverified",
          severity: "warning",
          field: "appPriceSchedule",
          message: "could not verify app price schedule",
        },
        {
          id: "iap.readiness.unverified",
          severity: "info",
          message: "Could not verify in-app purchase readiness for this app",
        },
        {
          id: "subscriptions.diagnostics.pricing_unverified",
          severity: "info",
          message: "Could not verify the subscription's prices",
        },
        {
          id: "subscriptions.review_readiness.needs_attention",
          severity: "warning",
          field: "state",
          message: 'Subscription "Monthly" (com.example.monthly) is READY_TO_SUBMIT',
        },
      ],
    });

    expect(run.status).toBe(0);
    const byHand = run.stdout.slice(run.stdout.indexOf(BY_HAND));
    expect(byHand).toContain("could not verify app price schedule");
    expect(byHand).toContain("Could not verify in-app purchase readiness");
    expect(byHand).toContain("Could not verify the subscription's prices");
    expect(byHand).toContain("is READY_TO_SUBMIT: add it to the version's submission");
    expect(run.stdout).not.toContain("still misses");
  });

  it("reads each locale's screenshots from its placements, not from asc validate's", async () => {
    const run = await status([], {
      bare: ["de-DE"],
      checks: [
        { id: "screenshots.required.any", severity: "error", message: "no screenshot sets found" },
      ],
    });

    expect(run.status).toBe(1);
    expect(run.stdout).toContain('de-DE · screenshots — no 6.9" screenshots are placed');
    expect(run.stdout).not.toContain("no screenshot sets found");
    expect(run.stderr).toContain("1 item(s) missing");
  });

  it("misses a locale of the Listing the version has no page for", async () => {
    const run = await status([], { locales: ["en-US", "en-GB", "de-DE"] });

    expect(run.status).toBe(1);
    expect(run.stdout).toContain("pl — in the Listing and not in App Store Connect's 1.0.0");
  });

  it("refuses a --listing that holds no settings", async () => {
    const run = await status([], { listing: join(temporaryDirectory(), "listing") });

    expect(run.status).toBe(1);
    expect(run.stderr).toContain("listing.json");
    expect(run.calls).toEqual([]);
  });

  it("asks App Store Connect only reads, with asc in read-only mode", async () => {
    vi.stubEnv("ASC_READ_ONLY", "0");

    const run = await status([], { locales: ["en-US"] });

    expect(process.env.ASC_READ_ONLY).toBe("1");
    expect(run.calls).toEqual([
      "--version",
      `versions list --app ${APP} --platform IOS --paginate --output json`,
      `validate --app ${APP} --version-id v1 --platform IOS --output json`,
      "localizations list --version v1 --paginate --output json",
      "asset-library specs --output json",
      "localizations placements list --localization-id loc-en-US --include image --sort placementGroupPosition --paginate --output json",
    ]);
  });

  it.each(["--confirm", "--check", "--write"])("has no %s flag", async (flag) => {
    const run = await status([flag]);

    expect(run.status).toBe(1);
    expect(run.stderr).toContain("usage: bascripts store status");
    expect(run.calls).toEqual([]);
  });

  it("ends the run when no version is editable", async () => {
    const run = await status([], { state: "READY_FOR_SALE" });

    expect(run.status).toBe(1);
    expect(run.stderr).toContain("no version of the app is editable");
  });
});
