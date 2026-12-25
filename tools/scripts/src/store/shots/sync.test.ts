// Holds `sync.ts` to answers typed by hand, offline: an `asc` answered in process records
// every call, so "refused before any write" is a log without an upload, a delete or a create.

import { join } from "node:path";

import { afterAll, describe, expect, it } from "vite-plus/test";

import { keptListing, removeTemporary, temporaryDirectory } from "#test/store/example-app.ts";
import { png, writePng } from "#test/store/png-fixtures.ts";
import { NOWHERE, fakeAsc, flagOf, inProcess, type Run, typing } from "#test/store/test-tools.ts";

import { uploadedName } from "./plan.ts";
import { main, parseOptions } from "./sync.ts";

afterAll(removeTemporary);

const APP = "1000000001";
const LOCALES = ["en-US", "en-GB", "de-DE", "pl"];
const GROUP = "IPHONE_69";
const DUO_GROUP = "IPHONE_DUO_PROFILE";
const HEADER = "PRODUCT_PAGE_HEADER_ASSET";
const SEARCH = "APP_STORE_SEARCH_RESULTS_ASSET";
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
          {
            specId: "sduo",
            dimensions: exactly(2007, 2853),
            compatiblePlacementTypes: ["APP_SCREENSHOT"],
          },
          {
            specId: "sduol",
            dimensions: exactly(2853, 2007),
            compatiblePlacementTypes: ["APP_SCREENSHOT"],
          },
          {
            specId: "suni",
            dimensions: exactly(5244, 2950),
            compatiblePlacementTypes: [SEARCH, HEADER],
          },
        ],
        placementTypes: [
          {
            placementTypeId: "APP_SCREENSHOT",
            acceptsAssetCategories: ["APP_SCREENSHOTS_AND_PREVIEWS"],
            specMappings: [
              { placementGroupId: GROUP, specs: ["s69"] },
              { placementGroupId: DUO_GROUP, specs: ["sduo", "sduol"] },
            ],
          },
          ...[HEADER, SEARCH].map((placementTypeId) => ({
            placementTypeId,
            acceptsAssetCategories: ["CREATIVE_ASSETS"],
            specMappings: [{ placementGroupId: "DEFAULT_PROFILE", specs: ["suni"] }],
          })),
        ],
      },
    },
  ],
};
const editable = {
  id: "v1",
  attributes: { versionString: "1.0.0", appVersionState: "PREPARE_FOR_SUBMISSION" },
};
const BYTES = png();
const NAMES = ["01-lock.png", "02-home.png"].map((file) => uploadedName(file, BYTES));
const DUO_BYTES = png({ width: 2007, height: 2853 });
const DUO_LANDSCAPE_BYTES = png({ width: 2853, height: 2007 });
const UNIVERSAL_BYTES = png({ width: 5244, height: 2950 });

/** A placement of an image by its file name, or of a video by its id. */
type Placement = { name: string; type: string; group: string; video?: boolean };
/** A 6.9" screenshot's placement of the image named `name`. */
const six = (name: string): Placement => ({ name, type: "APP_SCREENSHOT", group: GROUP });
/** A video placed as `type` in `group`. */
const videoOf = (type: string, group: string): Placement => ({
  name: "v1",
  type,
  group,
  video: true,
});

type Store = {
  placed?: Record<string, Placement[]>;
  library?: { id: string; fileName: string; state: string }[];
  locales?: string[];
  /** What the person at the terminal types; nobody is there without it. */
  line?: string;
  dirs?: { shots: string; listing: string };
  /** What `asc asset-library specs` returns. */
  ref?: typeof refData;
};
type Logged = Run & { calls: string[] };

/** The Store shots of the Example Listing: each locale holds the same two files, and with `full` an iPhone Duo set and the universal asset. */
function folder(full = false, duo: Uint8Array = DUO_BYTES): { shots: string; listing: string } {
  const shots = temporaryDirectory();
  for (const locale of LOCALES) {
    for (const file of ["01-lock.png", "02-home.png"]) {
      writePng(join(shots, locale, file), BYTES);
      if (full) {
        writePng(join(shots, locale, "duo", file), duo);
      }
    }
    if (full) {
      writePng(join(shots, locale, "universal.png"), UNIVERSAL_BYTES);
    }
  }
  return { shots, listing: keptListing() };
}

async function run(
  args: string[],
  {
    placed = {},
    library = [],
    locales = LOCALES,
    line,
    dirs = folder(),
    ref = refData,
  }: Store = {},
): Promise<Logged> {
  let uploads = 0;
  // The store as the apply leaves it: a create adds its image's file to the locale's set.
  const state = structuredClone(placed);
  const imageNames = new Map(library.map(({ id, fileName }) => [id, fileName]));
  const { asc, calls } = fakeAsc((call, { args: argv }) => {
    if (call.startsWith("versions list")) {
      return { data: [editable] };
    }
    if (call.startsWith("localizations list")) {
      return { data: locales.map((locale) => ({ id: `loc-${locale}`, attributes: { locale } })) };
    }
    if (call.startsWith("asset-library specs")) {
      return ref;
    }
    if (call.startsWith("asset-library view")) {
      return { data: { id: "lib" } };
    }
    if (call.startsWith("asset-library images list")) {
      return { data: library.map(({ id, ...attributes }) => ({ id, attributes })) };
    }
    if (call.startsWith("localizations placements list")) {
      const id = flagOf(argv, "--localization-id")?.replace("loc-", "") ?? "";
      const list = state[id] ?? [];
      return {
        data: list.map(({ name, type, group, video }, i) => ({
          id: `p-${id}-${i}`,
          attributes: { placementType: type, placementGroup: group },
          relationships:
            video === true
              ? { video: { data: { type: "videos", id: name } } }
              : { image: { data: { type: "images", id: `img-${name}` } } },
        })),
        included: list
          .filter(({ video }) => video !== true)
          .map(({ name }) => ({
            type: "images",
            id: `img-${name}`,
            attributes: { fileName: name },
          })),
      };
    }
    if (call.startsWith("asset-library images upload")) {
      uploads += 1;
      const fileName = (flagOf(argv, "--file") ?? "").split("/").at(-1) ?? "";
      imageNames.set(`new-${uploads}`, fileName);
      return { imageId: `new-${uploads}`, fileName, ready: true };
    }
    if (call.startsWith("localizations placements delete")) {
      return { deleted: true, deletedPlacementIds: [] };
    }
    if (call.startsWith("localizations placements create")) {
      const locale = flagOf(argv, "--localization-id")?.replace("loc-", "") ?? "";
      const name = imageNames.get(flagOf(argv, "--image-id") ?? "") ?? "";
      const type = flagOf(argv, "--placement-type") ?? "";
      const group = flagOf(argv, "--placement-group") ?? "";
      state[locale] = [...(state[locale] ?? []), { name, type, group }];
      return { id: "c", created: true };
    }
    if (call.startsWith("localizations placements reorder")) {
      return { reordered: true };
    }
    return undefined;
  });
  const result = await inProcess("store shots", () =>
    main(
      [...args, "--shots", dirs.shots, "--listing", dirs.listing, "--app", APP],
      {
        asc,
        terminal: typing(line),
      },
      NOWHERE,
    ),
  );
  return { ...result, calls };
}

const writes = (result: Logged): string[] =>
  result.calls.filter((call) => /upload|placements (create|delete|reorder)/.test(call));

const held: Store = {
  placed: Object.fromEntries(LOCALES.map((locale) => [locale, NAMES.map(six)])),
  library: NAMES.map((fileName, i) => ({ id: `lib-${i}`, fileName, state: "READY_FOR_REVIEW" })),
};

describe("parseOptions", () => {
  it("takes no flag as the plan", () => {
    expect(parseOptions([])).toEqual({
      check: false,
      confirm: false,
      offline: false,
      shots: undefined,
      listing: undefined,
      app: undefined,
    });
  });
  it("refuses --check with --confirm and an unknown flag", () => {
    expect(() => parseOptions(["--check", "--confirm"])).toThrow(/usage: bascripts store shots/);
    expect(() => parseOptions(["--apply"])).toThrow(/usage: bascripts store shots/);
  });
  it.each(["--check", "--confirm"])("refuses --offline with %s", (flag) => {
    expect(() => parseOptions(["--offline", flag])).toThrow(/cannot be combined/);
  });
});

describe("store shots", () => {
  it("plans what each locale lacks without writing", async () => {
    const result = await run([]);
    expect(result.status).toBe(0);
    expect(result.stdout).toContain(`en-US · 6.9" screenshots — missing: ${NAMES[0]}, ${NAMES[1]}`);
    expect(result.stdout).toContain(
      "an apply makes 14 call(s): 2 upload(s), 0 delete(s), 8 create(s), 4 reorder(s)",
    );
    expect(writes(result)).toEqual([]);
  });
  it("plans a stale set's deletes and out-of-order set", async () => {
    const result = await run([], {
      ...held,
      placed: { ...held.placed, pl: [six("old.png")], "de-DE": [...NAMES].reverse().map(six) },
    });
    expect(result.stdout).toContain('pl · 6.9" screenshots — stale: places old.png, lacks');
    expect(result.stdout).toContain('de-DE · 6.9" screenshots — out of order');
    expect(writes(result)).toEqual([]);
  });
  it("--check exits 0 on a matching store and 1 on drift", async () => {
    expect((await run(["--check"], held)).status).toBe(0);
    const drifting = await run(["--check"]);
    expect(drifting.status).toBe(1);
    expect(drifting.stderr).toContain("4 drift(s)");
  });
  it("--confirm refuses without a terminal, before any call", async () => {
    const result = await run(["--confirm"]);
    expect(result.status).toBe(1);
    expect(result.calls).toEqual([]);
  });
  it("--confirm refuses on any answer but y, before any write", async () => {
    const result = await run(["--confirm"], { line: "n" });
    expect(result.status).toBe(1);
    expect(writes(result)).toEqual([]);
  });
  it("--confirm refuses a finding before any read of the store", async () => {
    const dirs = folder();
    writePng(join(dirs.shots, "pl", "01-lock.png"), png({ colourType: 6 }));
    const result = await run(["--confirm"], { line: "y", dirs });
    expect(result.status).toBe(1);
    expect(result.calls).toEqual([]);
  });
  it("--confirm uploads each file once, then places and orders each locale", async () => {
    const result = await run(["--confirm"], { line: "y" });
    expect(result.status).toBe(0);
    expect(
      result.calls.filter((call) => call.startsWith("asset-library images upload")),
    ).toHaveLength(2);
    expect(
      result.calls.filter((call) => call.startsWith("localizations placements create")),
    ).toHaveLength(8);
    expect(result.calls.filter((call) => call.includes("placements reorder"))).toHaveLength(4);
    expect(result.stdout).toContain("applied 4 change(s) to 1.0.0");
  });
  it("--confirm changes nothing when the store matches", async () => {
    const result = await run(["--confirm"], { ...held, line: "y" });
    expect(result.status).toBe(0);
    expect(result.stdout).toContain("nothing to change");
    expect(writes(result)).toEqual([]);
  });
  it("refuses a locale only App Store Connect holds and one only the Listing holds", async () => {
    const result = await run(["--check"], {
      ...held,
      locales: ["en-US", "en-GB", "de-DE", "fr-FR"],
    });
    expect(result.stderr).toContain("fr-FR is in App Store Connect's 1.0.0 and not in the Listing");
    expect(result.stderr).toContain("pl is in the Listing and not in App Store Connect's 1.0.0");
  });
  it('plans the iPhone Duo set and the universal asset beside the 6.9" set', async () => {
    const duo = ["01-lock.png", "02-home.png"].map((file) =>
      uploadedName(`duo-${file}`, DUO_BYTES),
    );
    const universal = uploadedName("universal.png", UNIVERSAL_BYTES);
    const result = await run([], { ...held, dirs: folder(true) });
    expect(result.status).toBe(0);
    expect(result.stdout).toContain(`pl · iPhone Duo screenshots — missing: ${duo[0]}, ${duo[1]}`);
    expect(result.stdout).toContain(`pl · product page header — missing: ${universal}`);
    expect(result.stdout).toContain(`pl · search results asset — missing: ${universal}`);
    expect(result.stdout).not.toContain('6.9" screenshots');
    expect(result.stdout).toContain(
      "an apply makes 23 call(s): 3 upload(s), 0 delete(s), 16 create(s), 4 reorder(s)",
    );
    expect(writes(result)).toEqual([]);
  });
  it("plans a landscape iPhone Duo set in the same placement group as a portrait one", async () => {
    const duo = ["01-lock.png", "02-home.png"].map((file) =>
      uploadedName(`duo-${file}`, DUO_LANDSCAPE_BYTES),
    );
    const result = await run([], { ...held, dirs: folder(true, DUO_LANDSCAPE_BYTES) });
    expect(result.status).toBe(0);
    expect(result.stdout).toContain(`pl · iPhone Duo screenshots — missing: ${duo[0]}, ${duo[1]}`);
    expect(writes(result)).toEqual([]);
  });
  it("asks App Store Connect for the size the iPhone Duo files have", async () => {
    // Specs that take a portrait Duo image alone.
    const ref = structuredClone(refData);
    ref.data[0]?.attributes.imageSpecs.splice(2, 1);
    const result = await run(["--check"], {
      ...held,
      ref,
      dirs: folder(true, DUO_LANDSCAPE_BYTES),
    });
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("for a 2853×2007 image");
  });
  it("--confirm places the universal asset in both slots from one upload, and the iPhone Duo set", async () => {
    const result = await run(["--confirm"], { ...held, dirs: folder(true), line: "y" });
    expect(result.status).toBe(0);
    const uploads = result.calls.filter((call) => call.startsWith("asset-library images upload"));
    expect(uploads.filter((call) => call.includes("--category CREATIVE_ASSETS"))).toHaveLength(1);
    const creates = result.calls.filter((call) =>
      call.startsWith("localizations placements create"),
    );
    for (const [type, group] of [
      ["APP_SCREENSHOT", DUO_GROUP],
      [HEADER, "DEFAULT_PROFILE"],
      [SEARCH, "DEFAULT_PROFILE"],
    ]) {
      expect(
        creates.filter((call) =>
          call.includes(`--placement-type ${type} --placement-group ${group}`),
        ),
      ).toHaveLength(type === "APP_SCREENSHOT" ? 8 : 4);
    }
    expect((await run(["--check"], { ...held, dirs: folder(true) })).status).toBe(1);
  });
  it("needs no placement group for a set no locale holds", async () => {
    // Specs with the 6.9" size alone: no group takes the iPhone Duo set or the universal asset.
    const ref = structuredClone(refData);
    const attributes = ref.data[0]?.attributes;
    attributes?.imageSpecs.splice(1);
    attributes?.placementTypes.splice(1);
    attributes?.placementTypes[0]?.specMappings.splice(1);
    const result = await run(["--check"], { ...held, ref });
    expect(result.status).toBe(0);
  });
  it("refuses two sets the specs put in one placement group", async () => {
    const ref = structuredClone(refData);
    const [screenshot] = ref.data[0]?.attributes.placementTypes ?? [];
    screenshot?.specMappings.splice(0, 2, { placementGroupId: GROUP, specs: ["s69", "sduo"] });
    const result = await run([], { ...held, ref, dirs: folder(true) });
    expect(result.status).toBe(1);
    expect(result.stderr).toContain(
      'puts the 6.9" screenshots and the iPhone Duo screenshots in one placement group',
    );
  });
  it("refuses the universal asset when its two slots take different asset categories", async () => {
    const ref = structuredClone(refData);
    const search = ref.data[0]?.attributes.placementTypes.find(
      ({ placementTypeId }) => placementTypeId === SEARCH,
    );
    search?.acceptsAssetCategories.splice(0, 1, "OTHER");
    const result = await run(["--check"], { ...held, ref, dirs: folder(true) });
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("would go to the asset categories CREATIVE_ASSETS and OTHER");
  });
  it("removes a header video the universal asset replaces, and leaves a preview alone", async () => {
    const placed = Object.fromEntries(
      LOCALES.map((locale) => [
        locale,
        [...NAMES.map(six), videoOf(HEADER, "DEFAULT_PROFILE"), videoOf("APP_PREVIEW", GROUP)],
      ]),
    );
    const result = await run([], { ...held, placed, dirs: folder(true) });
    expect(result.stdout).toContain(
      `pl · product page header — stale: places video v1, lacks ${uploadedName("universal.png", UNIVERSAL_BYTES)}`,
    );
    expect(result.stdout).not.toContain("APP_PREVIEW");
  });
  it("refuses a file the library still processes", async () => {
    const result = await run(["--confirm"], {
      library: [{ id: "x", fileName: NAMES[0] ?? "", state: "UPLOAD_COMPLETE" }],
      line: "y",
    });
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("still processing");
    expect(writes(result)).toEqual([]);
  });
});
