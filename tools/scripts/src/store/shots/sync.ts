// `bascripts store shots`: the Store shots in `store/shots/` against the editable version in App Store
// Connect. No flag plans, `--check` exits 1 on drift, `--confirm` (the owner's) applies a green plan.
// It never deletes or archives a library image (docs/agents/store-shots.md).

import { copyFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";

import * as z from "zod/mini";

import { appIdOf } from "#src/store/app.ts";
import {
  type Assessment,
  readEditableVersion,
  runFlow,
  runOffline,
  type Tools,
} from "#src/store/apply.ts";
import { type Asc, AscError } from "#src/store/asc.ts";
import { withDefault } from "#src/store/defaults.ts";
import { LISTING, loadSettings } from "#src/store/listing/rules.ts";
import { Refusal, shownPath } from "#src/store/script.ts";

import { checkShots, formatShotFinding, SHOTS } from "./files.ts";
import {
  type Change,
  describeCalls,
  describeChange,
  imageStateSchema,
  type Placed,
  type Plan,
  planLocale,
  planOf,
  categoryClashes,
  refDataSchema,
  SETS,
  slotsOf,
  wantedFor,
} from "./plan.ts";

const USAGE =
  "usage: bascripts store shots [--check | --confirm | --offline] [--shots <dir>] [--listing <dir>] [--app <id>]";

export type Options = {
  check: boolean;
  confirm: boolean;
  offline: boolean;
  shots: string | undefined;
  listing: string | undefined;
  app: string | undefined;
};

const localizationsSchema = z.object({
  data: z.array(z.object({ id: z.string(), attributes: z.object({ locale: z.string() }) })),
});
const librarySchema = z.object({ data: z.object({ id: z.string() }) });
const imagesSchema = z.object({
  data: z.array(
    z.object({
      id: z.string(),
      attributes: z.object({ fileName: z.string(), state: imageStateSchema }),
    }),
  ),
});
const linkSchema = z.object({ data: z.nullable(z.object({ type: z.string(), id: z.string() })) });
// A placement names its image or its video; the reply's `included` carries each image's file name.
const placementsSchema = z.object({
  data: z.array(
    z.object({
      id: z.string(),
      attributes: z.object({ placementType: z.string(), placementGroup: z.string() }),
      relationships: z.object({ image: z.optional(linkSchema), video: z.optional(linkSchema) }),
    }),
  ),
  included: withDefault(
    z.array(
      z.object({
        type: z.string(),
        id: z.string(),
        attributes: z.object({ fileName: z.string() }),
      }),
    ),
    [],
  ),
});
// What asc prints after each write: an upload waits until the image is processed.
const uploadedSchema = z.object({ imageId: z.string(), fileName: z.string(), ready: z.boolean() });
const deletedSchema = z.object({
  deleted: z.literal(true),
  deletedPlacementIds: z.array(z.string()),
});
const createdSchema = z.object({ id: z.string(), created: z.literal(true) });
const reorderedSchema = z.object({ reordered: z.literal(true) });

function fail(message: string): never {
  throw new Refusal(message);
}

export function parseOptions(argv: string[]): Options {
  let values: {
    check?: boolean;
    confirm?: boolean;
    offline?: boolean;
    shots?: string;
    listing?: string;
    app?: string;
  };
  try {
    ({ values } = parseArgs({
      args: argv.filter((arg) => arg !== "--"),
      options: {
        check: { type: "boolean" },
        confirm: { type: "boolean" },
        offline: { type: "boolean" },
        shots: { type: "string" },
        listing: { type: "string" },
        app: { type: "string" },
      },
    }));
  } catch (error) {
    fail(`${error instanceof Error ? error.message : String(error)} — ${USAGE}`);
  }
  if (values.check === true && values.confirm === true) {
    fail(`--check reads App Store Connect and --confirm writes to it; pass one — ${USAGE}`);
  }
  if (values.offline === true && (values.check || values.confirm)) {
    fail(
      `--offline checks the files and reads no store: it cannot be combined with --check or --confirm — ${USAGE}`,
    );
  }
  return {
    check: values.check ?? false,
    confirm: values.confirm ?? false,
    offline: values.offline ?? false,
    shots: values.shots,
    listing: values.listing,
    app: values.app,
  };
}

/** The Store shots under `shots` against their rules, every finding printed; how many there are. */
function offlineFindings(shots: string, shown: string, locales: string[]): number {
  const findings = checkShots(shots, locales);
  if (findings.length > 0) {
    console.error(
      `store shots — ${findings.length} finding(s) by the Store shots' rules:\n  ${findings.map(formatShotFinding).join("\n  ")}`,
    );
  } else {
    console.log(`store shots — ${shown} keeps every rule.`);
  }
  return findings.length;
}

export type Localization = z.infer<typeof localizationsSchema>["data"][number];

/** The localizations of the version `versionId`, each its id and locale. */
export function readLocalizations(asc: Asc, versionId: string): Localization[] {
  return asc.json(
    ["localizations", "list", "--version", versionId, "--paginate"],
    localizationsSchema,
  ).data;
}

/** One locale's placements of an image, in the order each set shows them, by their images' file names. */
export function readPlacements(asc: Asc, localization: string): Placed[] {
  const { data, included } = asc.json(
    [
      "localizations",
      "placements",
      "list",
      "--localization-id",
      localization,
      "--include",
      "image",
      "--sort",
      "placementGroupPosition",
      "--paginate",
    ],
    placementsSchema,
  );
  return data.flatMap(({ id, attributes, relationships }) => {
    // A video placed as a preview is no set's, and the plan leaves its type alone; one placed as a
    // creative asset holds the slot the universal asset takes, so the plan reads it by its id.
    const image = relationships.image?.data ?? null;
    if (image === null) {
      const video = relationships.video?.data ?? null;
      return video === null
        ? []
        : [
            {
              id,
              type: attributes.placementType,
              group: attributes.placementGroup,
              name: `video ${video.id}`,
            },
          ];
    }
    const name = included.find((it) => it.type === image.type && it.id === image.id)?.attributes
      .fileName;
    if (name === undefined) {
      throw new AscError(`asc listed placement ${id} without the image it places`);
    }
    return [{ id, type: attributes.placementType, group: attributes.placementGroup, name }];
  });
}

type Site = {
  asc: Asc;
  root: string;
  shots: string;
  shown: string;
  locales: string[];
  brand: string;
};

/** The editable version's plan, each locale's drift and refusals printed, and what an apply of it needs. */
function assess(
  { asc, root, shots, shown, locales, brand }: Site,
  appOption: string | undefined,
): Assessment {
  const app = appIdOf(appOption, root);
  asc.requirePinned();
  const version = readEditableVersion(asc, app);
  const versionString = version.attributes.versionString;
  const localizations = readLocalizations(asc, version.id);
  const ref = asc.json(["asset-library", "specs"], refDataSchema);
  const slots = slotsOf(ref, SETS, (set) =>
    locales.some((locale) => set.files(join(shots, locale)).length > 0),
  );
  const library = asc.json(["asset-library", "view", "--app", app], librarySchema).data.id;
  const images = asc.json(
    ["asset-library", "images", "list", "--library-id", library, "--paginate"],
    imagesSchema,
  ).data;

  const refusals: string[] = [];
  const changes: Change[] = [];
  for (const { id, attributes } of localizations) {
    const { locale } = attributes;
    if (!locales.includes(locale)) {
      refusals.push(
        `${locale} is in App Store Connect's ${versionString} and not in the Listing, so no Store shots are set for it; remove it in App Store Connect`,
      );
      continue;
    }
    const wanted = slots.map(({ set, slot }) => ({
      set,
      slot,
      files: wantedFor(join(shots, locale), set, slot.category),
    }));
    const lacking = wanted.filter(({ set, files }) => set.required === true && files.length === 0);
    if (lacking.length > 0) {
      refusals.push(
        `${locale} has no ${lacking.map(({ set }) => set.label).join(" or ")} in ${shown}`,
      );
      continue;
    }
    changes.push(...planLocale({ locale, localization: id }, wanted, readPlacements(asc, id)));
  }
  for (const locale of locales) {
    if (!localizations.some(({ attributes }) => attributes.locale === locale)) {
      refusals.push(
        `${locale} is in the Listing and not in App Store Connect's ${versionString}; \`bascripts store listing --confirm\` adds it, then plan again`,
      );
    }
  }

  refusals.push(...categoryClashes(changes));
  const plan = planOf(
    changes,
    images.map(({ id, attributes }) => ({ id, ...attributes })),
  );
  for (const { fileName, state } of plan.processing) {
    refusals.push(
      `${fileName} is still processing in the asset library (${state}), so no apply places it yet; plan again in a few minutes`,
    );
  }
  if (plan.changes.length === 0) {
    console.log(`store shots — ${shown} matches App Store Connect's ${versionString}.`);
  } else {
    console.log(`store shots — ${shown} drifts from App Store Connect's ${versionString}:`);
    for (const change of plan.changes) {
      console.log(`  ${describeChange(change)}`);
    }
    console.log(`  ${describeCalls(plan)}`);
  }
  for (const refusal of refusals) {
    console.error(`store shots — ${refusal}`);
  }
  return {
    drift: plan.changes.length,
    refusals: refusals.length,
    target: { name: brand, id: app, version: versionString },
    apply: () => apply(asc, { library, versionString }, plan),
  };
}

/** Uploads each file of `plan` the `library` lacks, under its uploaded name; each held or uploaded file's image id. */
function upload(asc: Asc, library: string, plan: Plan): Map<string, string> {
  const images = new Map(plan.held);
  if (plan.uploads.length === 0) {
    return images;
  }
  // asc uploads a file under its own name, so each goes up as a copy under its uploaded name.
  const work = mkdtempSync(join(tmpdir(), "store-shots-sync-"));
  try {
    for (const { path, name, category } of plan.uploads) {
      const copy = join(work, name);
      copyFileSync(path, copy);
      const uploaded = asc.json(
        [
          "asset-library",
          "images",
          "upload",
          "--library-id",
          library,
          "--file",
          copy,
          "--category",
          category,
        ],
        uploadedSchema,
      );
      if (!uploaded.ready || uploaded.fileName !== name) {
        throw new AscError(
          `asc uploaded ${name} as ${uploaded.fileName}, ready: ${uploaded.ready}; plan again`,
        );
      }
      images.set(name, uploaded.imageId);
      console.log(`  uploaded ${name}`);
    }
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
  return images;
}

/** Orders `change`'s set by its names, from the placements its localization holds after the creates. */
function reorder(asc: Asc, change: Change): void {
  const inSet = readPlacements(asc, change.localization).filter(
    ({ type, group }) => type === change.type && group === change.group,
  );
  const ids = change.order.map((name) => inSet.find((placed) => placed.name === name)?.id);
  if (inSet.length !== change.order.length || ids.some((id) => id === undefined)) {
    throw new AscError(
      `${change.locale} · ${change.label} holds ${inSet.map(({ name }) => name).join(", ")} after its creates, not the Store shots' ${change.order.join(", ")}; plan again`,
    );
  }
  asc.json(
    [
      "localizations",
      "placements",
      "reorder",
      "--localization-id",
      change.localization,
      "--placement-group",
      change.group,
      "--placement-ids",
      ids.join(","),
    ],
    reorderedSchema,
  );
}

/**
 * Applies `plan`: the uploads first, then each drifting localization in turn, its deletes before its
 * creates, since a set holds at most ten, and its orders last. A run cut off midway leaves drift
 * the next plan reads afresh.
 */
function apply(asc: Asc, target: { library: string; versionString: string }, plan: Plan): void {
  const { library, versionString } = target;
  const images = upload(asc, library, plan);
  const localizations = [...new Set(plan.changes.map(({ localization }) => localization))];
  for (const localization of localizations) {
    const changes = plan.changes.filter((change) => change.localization === localization);
    const deletes = changes.flatMap((change) => change.deletes);
    if (deletes.length > 0) {
      asc.json(
        [
          "localizations",
          "placements",
          "delete",
          "--placement-ids",
          deletes.join(","),
          "--confirm",
        ],
        deletedSchema,
      );
    }
    for (const change of changes) {
      for (const { name } of change.creates) {
        const image = images.get(name);
        if (image === undefined) {
          throw new AscError(`no library image holds ${name}; plan again`);
        }
        asc.json(
          [
            "localizations",
            "placements",
            "create",
            "--localization-id",
            localization,
            "--image-id",
            image,
            "--placement-type",
            change.type,
            "--placement-group",
            change.group,
          ],
          createdSchema,
        );
      }
    }
    for (const change of changes.filter(({ order }) => order.length > 0)) {
      reorder(asc, change);
    }
    for (const change of changes) {
      console.log(`  applied ${describeChange(change)}`);
    }
  }
  console.log(
    `store shots — applied ${plan.changes.length} change(s) to ${versionString}; run \`bascripts store shots --check\` to read the store back.`,
  );
}

/** `argv` run on the Consumer App at `root`: its `store/shots/` and `store/listing/`, or the directories the flags name. */
export async function main(argv: string[], { asc, terminal }: Tools, root: string): Promise<void> {
  const options = parseOptions(argv);
  const shots = resolve(options.shots ?? join(root, SHOTS));
  let settings: ReturnType<typeof loadSettings>;
  try {
    settings = loadSettings(resolve(options.listing ?? join(root, LISTING)));
  } catch (error) {
    fail(error instanceof Error ? error.message : String(error));
  }
  const shown = shownPath(root, shots);
  const site: Site = { asc, root, shots, shown, locales: settings.locales, brand: settings.brand };
  if (options.offline) {
    runOffline({ shown, offline: () => offlineFindings(shots, shown, settings.locales) });
    return;
  }
  await runFlow(
    options,
    {
      name: "store shots",
      shown,
      drift: "drift(s)",
      // Printed before asc runs, so an asc that fails does not hide them.
      offline: () => offlineFindings(shots, shown, settings.locales),
      assess: () => assess(site, options.app),
    },
    terminal,
  );
}
