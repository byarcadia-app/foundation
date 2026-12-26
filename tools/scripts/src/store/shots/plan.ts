// The plan `store shots` prints and an apply follows: each locale's placed sets against
// its folder's Store shots. A file is uploaded to the App Asset Library once, under its name with a
// hash of its bytes, so drift is a difference of names.

import { existsSync, readFileSync } from "node:fs";
import { extname, join } from "node:path";

import * as z from "zod/mini";

import { AscError } from "#src/store/asc.ts";

import { shotNamesIn } from "./files.ts";
import {
  DUO_DIR,
  DUO_SIZE,
  DUO_SIZES,
  pngSize,
  sameOrientation,
  sha256Of,
  SHOT_SIZE,
  type Size,
  UNIVERSAL,
  UNIVERSAL_SIZE,
} from "./rules.ts";

// Eight hex digits, as a short commit hash: a name stays readable in App Store Connect.
const HASH_DIGITS = 8;

export const SCREENSHOT = "APP_SCREENSHOT";
export const HEADER = "PRODUCT_PAGE_HEADER_ASSET";
export const SEARCH = "APP_STORE_SEARCH_RESULTS_ASSET";

/**
 * A set the Store shots place in each localization: its placement type, its images' size, its files
 * below a locale's folder, and whether every locale needs it.
 */
export type SetSpec = {
  type: string;
  size: Size;
  /** The sizes a set in either orientation may have, of which its files pick `size`. */
  sizes?: readonly Size[];
  label: string;
  files: (localeDir: string) => string[];
  required?: true;
};
const universalIn = (dir: string): string[] =>
  existsSync(join(dir, UNIVERSAL)) ? [UNIVERSAL] : [];
/**
 * The sets of a locale's folder, each in its own placement group: the 6.9" screenshots, the iPhone
 * Duo ones in `duo/`, and the universal creative asset, placed as the product page header and in
 * the search results. A set with no file leaves its group empty.
 */
export const SETS: readonly SetSpec[] = [
  {
    type: SCREENSHOT,
    size: SHOT_SIZE,
    label: '6.9" screenshots',
    files: shotNamesIn,
    required: true,
  },
  {
    type: SCREENSHOT,
    size: DUO_SIZE,
    sizes: DUO_SIZES,
    label: "iPhone Duo screenshots",
    files: (dir) => shotNamesIn(join(dir, DUO_DIR)).map((name) => `${DUO_DIR}/${name}`),
  },
  { type: HEADER, size: UNIVERSAL_SIZE, label: "product page header", files: universalIn },
  { type: SEARCH, size: UNIVERSAL_SIZE, label: "search results asset", files: universalIn },
];

/**
 * `SETS`, a set of two orientations at the size its first file under `dirs` is in, as the offline
 * rules read it. A file of no size App Store Connect takes is their finding, not the plan's.
 */
export function setsIn(dirs: readonly string[]): SetSpec[] {
  return SETS.map((set) => {
    const [first] = dirs.flatMap((dir) => set.files(dir).map((file) => join(dir, file)));
    const own = first === undefined ? null : pngSize(readFileSync(first));
    const size = own === null ? undefined : set.sizes?.find((it) => sameOrientation(it, own));
    return size === undefined ? set : { ...set, size };
  });
}

// The states of a library image, as Apple's OpenAPI lists them. One processed, in review or approved
// is placed; one still processing waits, since asc's upload ends only at PREPARE_FOR_SUBMISSION; one
// awaiting its bytes, failed, rejected or archived never will be, so the library lacks its file.
const IMAGE_STATES = [
  "AWAITING_UPLOAD",
  "UPLOAD_COMPLETE",
  "COMPLETE",
  "PREPARE_FOR_SUBMISSION",
  "READY_FOR_REVIEW",
  "WAITING_FOR_REVIEW",
  "IN_REVIEW",
  "ACCEPTED",
  "APPROVED",
  "FAILED",
  "REJECTED",
  "ARCHIVED",
] as const;
type ImageState = (typeof IMAGE_STATES)[number];
export const imageStateSchema: z.ZodMiniType<ImageState> = z.enum(IMAGE_STATES);
const PLACEABLE = new Set<ImageState>([
  "PREPARE_FOR_SUBMISSION",
  "READY_FOR_REVIEW",
  "WAITING_FOR_REVIEW",
  "IN_REVIEW",
  "ACCEPTED",
  "APPROVED",
]);
const PROCESSING = new Set<ImageState>(["UPLOAD_COMPLETE", "COMPLETE"]);

// The parts of `asc asset-library specs` the plan reads: each image spec's size and the placement
// types it suits, and each placement type's asset categories and groups with the specs each takes.
type RefData = {
  data: [
    {
      attributes: {
        imageSpecs: {
          specId: string;
          dimensions: { minWidth: number; maxWidth: number; minHeight: number; maxHeight: number };
          compatiblePlacementTypes: string[];
        }[];
        placementTypes: {
          placementTypeId: string;
          acceptsAssetCategories: string[];
          specMappings: { placementGroupId: string; specs: string[] }[];
        }[];
      };
    },
  ];
};
export const refDataSchema: z.ZodMiniType<RefData> = z.object({
  data: z.tuple([
    z.object({
      attributes: z.object({
        imageSpecs: z.array(
          z.object({
            specId: z.string(),
            dimensions: z.object({
              minWidth: z.number(),
              maxWidth: z.number(),
              minHeight: z.number(),
              maxHeight: z.number(),
            }),
            compatiblePlacementTypes: z.array(z.string()),
          }),
        ),
        placementTypes: z.array(
          z.object({
            placementTypeId: z.string(),
            acceptsAssetCategories: z.array(z.string()),
            specMappings: z.array(
              z.object({ placementGroupId: z.string(), specs: z.array(z.string()) }),
            ),
          }),
        ),
      }),
    }),
  ]),
});

/** A Store shot: where it is, the name it is uploaded under, and the library category it goes to. */
export type Upload = { path: string; name: string; category: string };
/** One placement of a locale, its image's file name beside it. */
export type Placed = { id: string; type: string; group: string; name: string };
/** Where a set is placed, its type and group, the category its images are uploaded to, and its label. */
export type Slot = { type: string; group: string; category: string; label: string };
/** A set of one localization: where it goes and the files it holds there. */
export type Wanted = { slot: Slot; files: Upload[] };

/**
 * A group that drifts in one localization, and what an apply does to it: deletes first, since a set
 * holds at most ten, then creates, then orders the set by `order`, its names.
 */
export type Change = {
  locale: string;
  localization: string;
  label: string;
  type: string;
  group: string;
  how: string;
  deletes: string[];
  creates: Upload[];
  order: string[];
};
/** A library image by the plan's reading: its id, file name and state. */
export type Image = { id: string; fileName: string; state: ImageState };
/**
 * The plan over every locale: its changes, each file to upload, the library image each held file is
 * placed from, and each file the library still processes, which no apply places yet.
 */
export type Plan = {
  changes: Change[];
  uploads: Upload[];
  held: Map<string, string>;
  processing: Image[];
};

/** The name `file` is uploaded under: its name with a hash of its `bytes`, so equal bytes give one name. */
export function uploadedName(file: string, bytes: Uint8Array): string {
  const extension = extname(file);
  const hash = sha256Of(bytes).slice(0, HASH_DIGITS);
  return `${file.slice(0, file.length - extension.length)}.${hash}${extension}`;
}

/** The one placement group of `set`'s type that takes an image of its size, as the reference data says. */
export function slotOf(ref: RefData, { type: placement, size, label }: SetSpec): Slot {
  const [{ attributes }] = ref.data;
  const specs = new Set(
    attributes.imageSpecs
      .filter(
        ({ dimensions: d, compatiblePlacementTypes }) =>
          d.minWidth <= size.width &&
          size.width <= d.maxWidth &&
          d.minHeight <= size.height &&
          size.height <= d.maxHeight &&
          compatiblePlacementTypes.includes(placement),
      )
      .map(({ specId }) => specId),
  );
  const type = attributes.placementTypes.find(
    ({ placementTypeId }) => placementTypeId === placement,
  );
  const groups = [
    ...new Set(
      (type?.specMappings ?? [])
        .filter((mapping) => mapping.specs.some((spec) => specs.has(spec)))
        .map((mapping) => mapping.placementGroupId),
    ),
  ];
  const categories = type?.acceptsAssetCategories ?? [];
  const [group] = groups;
  const [category] = categories;
  if (group === undefined || groups.length > 1) {
    throw new AscError(
      `asc asset-library specs names ${groups.length} placement group(s) of ${placement} for a ${size.width}×${size.height} image (${groups.join(", ")}); the plan needs one`,
    );
  }
  if (category === undefined || categories.length > 1) {
    throw new AscError(
      `asc asset-library specs names ${categories.length} asset categories for ${placement} (${categories.join(", ")}); an upload needs one`,
    );
  }
  return { type: placement, group, category, label };
}

/** A placement's type and group, as one key. */
export const slotKey = ({ type, group }: { type: string; group: string }): string =>
  `${type} ${group}`;

/**
 * Each of `sets` with its slot, for a set every locale needs or one `held` says some locale holds
 * files of: a set no locale holds needs no group from the reference data. Two sets in one group would
 * plan one set over the other, so that refuses.
 */
export function slotsOf(
  ref: RefData,
  sets: readonly SetSpec[],
  held: (set: SetSpec) => boolean,
): { set: SetSpec; slot: Slot }[] {
  const slots = sets
    .filter((set) => set.required === true || held(set))
    .map((set) => ({ set, slot: slotOf(ref, set) }));
  for (const [i, { set, slot }] of slots.entries()) {
    const other = slots.findIndex((it) => slotKey(it.slot) === slotKey(slot));
    if (other !== i) {
      throw new AscError(
        `asc asset-library specs puts the ${slots[other]?.set.label} and the ${set.label} in one placement group, ${slot.type} ${slot.group}; the plan needs one group per set`,
      );
    }
  }
  return slots;
}

/** Each file `changes` upload to two asset categories, which one library image cannot be in. */
export function categoryClashes(changes: Change[]): string[] {
  const categories = new Map<string, Set<string>>();
  for (const { name, category } of changes.flatMap(({ creates }) => creates)) {
    categories.set(name, (categories.get(name) ?? new Set()).add(category));
  }
  return [...categories]
    .filter(([, of]) => of.size > 1)
    .map(
      ([name, of]) =>
        `${name} would go to the asset categories ${[...of].join(" and ")}; one library image is in one`,
    );
}

/**
 * The files of `set` in a locale's folder `dir`, in the order the product page shows them, with their
 * uploaded names: a file in `duo/` goes up as `duo-<name>`.
 */
export function wantedFor(dir: string, set: SetSpec, category: string): Upload[] {
  return set.files(dir).map((file) => {
    const path = join(dir, file);
    return { path, name: uploadedName(file.replaceAll("/", "-"), readFileSync(path)), category };
  });
}

/** `names` on one line: two in full, more as the first and the last with the count. */
function shown(names: string[]): string {
  if (names.length <= 2) {
    return names.join(", ");
  }
  return `${names[0]} … ${names.at(-1)} (${names.length})`;
}

/** How the `placed` names differ from the `wanted` ones; null when they are the same, in the same order. */
function difference(placed: string[], wanted: string[]): string | null {
  if (placed.length === wanted.length && placed.every((name, i) => name === wanted[i])) {
    return null;
  }
  if (wanted.length === 0) {
    return `a set the Store shots do not hold: ${shown(placed)}`;
  }
  if (placed.length === 0) {
    return `missing: ${shown(wanted)}`;
  }
  const extra = placed.filter((name, i) => !wanted.includes(name) || placed.indexOf(name) !== i);
  const lacking = wanted.filter((name) => !placed.includes(name));
  if (extra.length === 0 && lacking.length === 0) {
    const at = placed.findIndex((name, i) => name !== wanted[i]);
    return `out of order: place ${at + 1} holds ${placed[at]}, the Store shots' ${wanted[at]}`;
  }
  const parts = [
    extra.length > 0 ? `places ${shown(extra)}` : null,
    lacking.length > 0 ? `lacks ${shown(lacking)}` : null,
  ];
  return `stale: ${parts.filter((part) => part !== null).join(", ")}`;
}

/**
 * One localization's changes: each `wanted` set's group in turn, then every other group of the same
 * types it places images in, which the Store shots leave empty. A placement of another type, such as
 * a preview, is left alone.
 */
export function planLocale(
  { locale, localization }: { locale: string; localization: string },
  wanted: Wanted[],
  placements: Placed[],
): Change[] {
  const types = new Set(wanted.map(({ slot }) => slot.type));
  const placed = placements.filter(({ type }) => types.has(type));
  const groups = [
    ...new Map(
      [...wanted.map(({ slot }) => slot), ...placed].map((it) => [
        slotKey(it),
        { type: it.type, group: it.group },
      ]),
    ).values(),
  ];
  return groups.flatMap(({ type, group }): Change[] => {
    const set = wanted.find(({ slot }) => slotKey(slot) === slotKey({ type, group }));
    const files = set?.files ?? [];
    const inGroup = placed.filter((it) => slotKey(it) === slotKey({ type, group }));
    const names = files.map(({ name }) => name);
    const how = difference(
      inGroup.map(({ name }) => name),
      names,
    );
    if (how === null) {
      return [];
    }
    const deletes = inGroup
      .filter(
        ({ name }, i) => !names.includes(name) || inGroup.findIndex((it) => it.name === name) !== i,
      )
      .map(({ id }) => id);
    const creates = files.filter(({ name }) => !inGroup.some((it) => it.name === name));
    // Where Apple puts a new placement in a set is not documented, so a drifting set is ordered after.
    const order = names.length > 1 ? names : [];
    const label =
      set?.slot.label ?? (type === SCREENSHOT ? `screenshots ${group}` : `${type} ${group}`);
    return [{ locale, localization, label, type, group, how, deletes, creates, order }];
  });
}

/**
 * The plan over every locale's `changes` and the `library`'s images: a file an apply places is placed
 * from a library image of its name that can be placed, waits while one is processing, and is
 * uploaded once otherwise.
 */
export function planOf(changes: Change[], library: Image[]): Plan {
  const held = new Map<string, string>();
  const processing = new Map<string, Image>();
  const uploads = new Map<string, Upload>();
  for (const upload of changes.flatMap(({ creates }) => creates)) {
    const images = library.filter(({ fileName }) => fileName === upload.name);
    const placeable = images.find(({ state }) => PLACEABLE.has(state));
    const pending = images.find(({ state }) => PROCESSING.has(state));
    if (placeable !== undefined) {
      held.set(upload.name, placeable.id);
    } else if (pending !== undefined) {
      processing.set(upload.name, pending);
    } else {
      uploads.set(upload.name, upload);
    }
  }
  return {
    changes: changes.toSorted((a, b) => a.locale.localeCompare(b.locale)),
    uploads: [...uploads.values()].toSorted((a, b) => a.name.localeCompare(b.name)),
    held,
    processing: [...processing.values()].toSorted((a, b) => a.fileName.localeCompare(b.fileName)),
  };
}

export function describeChange({ locale, label, how }: Change): string {
  return `${locale} · ${label} — ${how}`;
}

/** The calls an apply makes, by kind: one upload per file, one delete per placement, one reorder per set. */
export function describeCalls({ changes, uploads }: Plan): string {
  // One delete call per localization, whatever number of placements it removes.
  const deletes = new Set(
    changes.filter((change) => change.deletes.length > 0).map((change) => change.localization),
  ).size;
  const creates = changes.reduce((sum, change) => sum + change.creates.length, 0);
  const reorders = changes.filter(({ order }) => order.length > 0).length;
  const total = uploads.length + deletes + creates + reorders;
  return `an apply makes ${total} call(s): ${uploads.length} upload(s), ${deletes} delete(s), ${creates} create(s), ${reorders} reorder(s)`;
}
