// ADR 0012's Layers as overrides. oxlint keeps the last matching override's rule whole, so each file
// set gets its full rule, the import bans too, and the order is load-bearing: Layers, pairs, owner
// folders, then single files. An app's override after them adds `ownerPatterns` and `importBans`.
import type { OxlintOverride } from "oxlint";

import { type ImportBans, type Pattern, importBans } from "./bans.ts";

export type { Pattern } from "./bans.ts";

type NamedPair = { readonly folder: string; readonly importNames: readonly string[] };

/** A folder of the paired Layer, alone or with the only names its importer takes from it. */
export type Pair = string | NamedPair;

/** The Layer whose folders import one another only by a pair the map lists. */
export type PairedLayer = {
  /** One of `entered`. */
  readonly layer: string;
  /** The pairs of each folder of the Layer, keyed by importer. */
  readonly pairs: Readonly<Record<string, readonly Pair[]>>;
  /** The app's lint config, such as `oxlint.config.mts`: a message sends a new pair there. */
  readonly config: string;
};

export type LayerMap = {
  /**
   * Every Layer of `src/` and what it imports besides itself: a Layer below it, such as `infra`, or
   * one folder of the paired Layer, such as `modules/cities`.
   */
  readonly layers: Readonly<Record<string, readonly string[]>>;
  /** The Layers whose folders are entered through their `index.ts`, by `@/` only. */
  readonly entered: readonly string[];
  /** The Layers entered through their own `index.ts`, by `@/` only, such as `db`. */
  readonly enteredWhole: readonly string[];
  /** The paired Layer. A new app has none, and its Layers import by the direction alone. */
  readonly paired?: PairedLayer;
  /** A file that imports past an `index.ts`, and the paths it imports. A new app has none. */
  readonly deepImports?: Readonly<Record<string, readonly string[]>>;
  /** The files that wrap heroui-native's `Button` into the app's own, which import it. */
  readonly buttonWrappers?: readonly string[];
  /** A package and the one folder of `src/` that imports it, such as `src/infra/storage/`. */
  readonly owners: Owners;
  /** The doc of the import rules, named in every message. */
  readonly docs: string;
};

/** A package and the one folder of `src/` that imports it, written with its trailing `/`. */
export type Owners = Readonly<Record<string, string>>;

type Importer = {
  /** The file or the folder, with its trailing `/`, whose files the override holds. */
  readonly path: string;
  readonly label: string;
  readonly layer: string;
  readonly pairs: readonly Pair[];
  /** The Layers that import this folder, which it may not import back. */
  readonly above: readonly string[];
  readonly deep: readonly string[];
  /** The file wraps heroui-native's `Button`, so it imports it. */
  readonly wrapsButton?: boolean;
};

const isNamed = (pair: Pair): pair is NamedPair => typeof pair !== "string";

const folderOf = (pair: Pair): string => (isNamed(pair) ? pair.folder : pair);

const listed = (names: readonly string[]): string =>
  names.length === 0 ? "nothing" : names.join(", ");

/** What an importer reaches: the Layers below it, and the folders of the paired Layer it pairs with. */
type Reach = {
  readonly below: readonly string[];
  /** The paired Layer, when the importer imports it only by the folders of `pairs`. */
  readonly pairedOnly: PairedLayer | undefined;
  readonly pairs: readonly string[];
};

const reachOf = (map: LayerMap, importer: Importer): Reach => ({
  below: (map.layers[importer.layer] ?? []).filter(
    (name) => !name.includes("/") && !importer.above.includes(name),
  ),
  pairedOnly:
    map.paired !== undefined && (importer.layer === map.paired.layer || importer.pairs.length > 0)
      ? map.paired
      : undefined,
  pairs: importer.pairs.map(folderOf),
});

const pairRule = (paired: PairedLayer, importer: Importer, reach: Reach): string =>
  reach.pairs.length === 0
    ? `${importer.label} imports no folder of src/${paired.layer}/ until ${paired.config} lists the pair`
    : `${importer.label} imports only ${listed(reach.pairs)} of src/${paired.layer}/; a new pair is listed in ${paired.config}`;

const layerPatterns = (map: LayerMap, importer: Importer, reach: Reach): Pattern[] => {
  const { below, pairedOnly } = reach;
  const denied = Object.keys(map.layers).filter(
    (name) => name !== importer.layer && !below.includes(name) && name !== pairedOnly?.layer,
  );
  const patterns: Pattern[] = [];

  if (denied.length > 0) {
    const allowed = below.length === 0 ? "no other Layer" : `only ${listed(below)} below it`;

    patterns.push({
      group: denied.flatMap((name) => [`@/${name}`, `@/${name}/**`]),
      message: `src/${importer.layer}/ imports ${allowed}, never ${listed(denied)} (${map.docs}).`,
    });
  }

  if (pairedOnly !== undefined) {
    // A path past a folder's index is the entry rule's. oxlint lets through what any `!` of the rule
    // names, so this pattern holds only the entries: a `/**` beside each pair would open its files.
    patterns.push({
      group: [
        `@/${pairedOnly.layer}/*`,
        ...reach.pairs.map((folder) => `!@/${pairedOnly.layer}/${folder}`),
      ],
      message: `${pairRule(pairedOnly, importer, reach)} (${map.docs}).`,
    });
  }

  return patterns;
};

// oxlint reports each pattern a path matches, and it cannot tell a paired folder's files from an
// unpaired one's without a `!`, so the paired Layer's message names the pairs as well: the fix of a
// path past an unpaired folder's index is a pair too.
const entryPatterns = (map: LayerMap, importer: Importer, reach: Reach): Pattern[] =>
  map.entered.map((layer, index) => ({
    group: [`@/${layer}/*/**`, ...(index === 0 ? importer.deep.map((path) => `!${path}`) : [])],
    message: `Each folder of src/${layer}/ is entered through its index.ts: export what you need there.${
      reach.pairedOnly?.layer === layer ? ` ${pairRule(reach.pairedOnly, importer, reach)}` : ""
    } (${map.docs}).`,
  }));

// A Layer of `enteredWhole` is held only where the importer reaches it: the direction refuses the rest.
const wholePatterns = (map: LayerMap, reach: Reach): Pattern[] =>
  map.enteredWhole
    .filter((layer) => reach.below.includes(layer))
    .map((layer) => ({
      group: [`@/${layer}/**`],
      message: `src/${layer}/ is entered through its index.ts: export what you need there (${map.docs}).`,
    }));

// Rust's regex has no lookahead, so the relative patterns go by depth. A folder of an entered Layer
// is flat: from it, `../x` and `../../x` stay in `src/`, and `../../../x`, such as an asset, leaves.
const relativePatterns = (map: LayerMap, importer: Importer): Pattern[] => [
  map.entered.includes(importer.layer)
    ? {
        regex: "^(\\./)*\\.\\./(\\./)*(\\.\\./(\\./)*)?[^./]",
        message: `A relative import stays inside its folder of src/${importer.layer}/, which has no subfolder: reach another folder through @/ (${map.docs}).`,
      }
    : {
        regex: `^(\\./)*\\.\\./(\\.\\.?/)*(${Object.keys(map.layers).join("|")})(/|$)`,
        message: `Import another Layer through @/, never by a relative path (${map.docs}).`,
      },
  {
    // The depth above counts the leading `../`, so a `..` after a named or an empty segment, as in
    // `./sub/../../x` or `.//../x`, would climb past it.
    regex: "^\\.\\.?/(.*/)?(/|([^/]*[^/.][^/]*|\\.{3,})/(.*/)?\\.\\.(/|$))",
    message: `Write a relative import in its plain form, such as ../x, never through a folder it climbs back out of (${map.docs}).`,
  },
  {
    regex: "^\\.\\.?/(.*/)?src(/|$)",
    message: `Import from src/ through @/, never by a relative path (${map.docs}).`,
  },
];

/**
 * The ban on each package of `owners` outside its folder, for the files under `path`; a folder that
 * owns a package, or a file in one, imports it.
 */
export const ownerPatterns = (owners: Owners, path: string, docs: string): Pattern[] =>
  Object.entries(owners)
    .filter(([, owner]) => !path.startsWith(owner))
    .map(([name, owner]) => ({
      // A `group` name with no slash matches the last segment of any path, such as `./name`.
      regex: `^${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(/|$)`,
      message: `${name} is imported only in ${owner}: take what you need from there (${docs}).`,
    }));

const restrictions = (map: LayerMap, importer: Importer): ImportBans => {
  const reach = reachOf(map, importer);
  const bans = importBans({ wrapsButton: importer.wrapsButton === true });
  const patterns: Pattern[] = [
    ...layerPatterns(map, importer, reach),
    ...entryPatterns(map, importer, reach),
    ...wholePatterns(map, reach),
    ...relativePatterns(map, importer),
    ...ownerPatterns(map.owners, importer.path, map.docs),
    ...bans.patterns,
  ];
  const layer = map.paired?.layer ?? "";
  const paths = importer.pairs.filter(isNamed).map((pair) => ({
    name: `@/${layer}/${pair.folder}`,
    allowImportNames: [...pair.importNames],
    message: `${importer.label} takes only ${listed(pair.importNames)} from ${pair.folder} (${map.docs}).`,
  }));

  return { paths: [...paths, ...bans.paths], patterns };
};

/** The importer of `path`: a folder, with its trailing `/`, or one file. */
const importerOf = (map: LayerMap, path: string): Importer => {
  const [, layer = "", folder = ""] = path.split("/");
  const { paired } = map;

  if (layer === paired?.layer) {
    return {
      path,
      label: `src/${layer}/${folder}/`,
      layer,
      pairs: paired.pairs[folder] ?? [],
      above: Object.keys(map.layers).filter((name) =>
        (map.layers[name] ?? []).includes(`${layer}/${folder}`),
      ),
      deep: [],
    };
  }

  const pairs =
    paired === undefined
      ? []
      : (map.layers[layer] ?? [])
          .filter((name) => name.startsWith(`${paired.layer}/`))
          .map((name) => name.slice(paired.layer.length + 1));

  return { path, label: `src/${layer}/`, layer, pairs, above: [], deep: [] };
};

const override = (map: LayerMap, importer: Importer): OxlintOverride => ({
  files: [importer.path.endsWith("/") ? `${importer.path}**` : importer.path],
  rules: { "no-restricted-imports": ["error", restrictions(map, importer)] },
});

// A key is both a glob and a path: a glob character or a `./` would miss its files unseen.
const plainPath = (path: string, what: string): string => {
  if (!path.startsWith("src/") || /[*?[\]{}()!]/.test(path)) {
    throw new Error(`${what} names its path plainly from the root: ${path}`);
  }

  return path;
};

// The `!` of a deepImports path lets it past every pattern of the rule, the direction of the Layers
// and the pairs too, so a path is listed only when the importer may import its folder: one in its
// own Layer or a Layer below it, and in the paired Layer only one it pairs with or its own.
const opens = (map: LayerMap, importer: Importer, path: string): boolean => {
  const segments = path.split("/");
  const [root, layer = "", folder = ""] = segments;
  // A path past an index.ts names a file in a folder of an entered Layer, or in a Layer entered whole.
  const plain =
    root === "@" &&
    segments.length > (map.enteredWhole.includes(layer) ? 2 : 3) &&
    !/[*?[\]{}()!]/.test(path) &&
    segments.every((segment) => segment !== "" && segment !== "." && segment !== "..");

  if (!plain || !Object.hasOwn(map.layers, layer)) {
    return false;
  }

  const reach = reachOf(map, importer);

  if (reach.pairedOnly?.layer === layer) {
    return reach.pairs.includes(folder) || importer.path.startsWith(`src/${layer}/${folder}/`);
  }

  return layer === importer.layer || reach.below.includes(layer);
};

// A folder's override would come last and replace those of the owners and pairs inside it.
const fileImporter = (map: LayerMap, file: string, what: string): Importer => {
  if (file.endsWith("/")) {
    throw new Error(`${what} names a file, never a folder: ${file}`);
  }

  return importerOf(map, plainPath(file, what));
};

const deepImporter = (map: LayerMap, file: string, paths: readonly string[]): Importer => {
  const importer = fileImporter(map, file, "deepImports");

  for (const path of paths) {
    if (!opens(map, importer, path)) {
      throw new Error(
        `deepImports opens ${path} to ${file}, which takes a path past an index.ts only by @/ into a Layer below it, a folder it pairs with or its own (${map.docs}).`,
      );
    }
  }

  return { ...importer, deep: paths };
};

const check = (map: LayerMap): void => {
  if (map.paired !== undefined && !map.entered.includes(map.paired.layer)) {
    throw new Error(`The paired Layer is one of entered: ${map.paired.layer}`);
  }

  for (const layer of map.enteredWhole) {
    if (!Object.hasOwn(map.layers, layer) || map.entered.includes(layer)) {
      throw new Error(`enteredWhole names a Layer of the map that entered does not name: ${layer}`);
    }
  }

  // Without a paired Layer, a folder of one would be dropped from the map unseen.
  const prefix = `${map.paired?.layer ?? ""}/`;

  for (const name of Object.values(map.layers).flat()) {
    if (name.includes("/") && !(map.paired !== undefined && name.startsWith(prefix))) {
      throw new Error(`layers names a folder that is no folder of the paired Layer: ${name}`);
    }
  }
};

// The ban on `export *`: it hides what a Layer offers, which its `index.ts` lists name by name. Only
// `export *` counts, so `export { name } from` stays, and oxlint's message is its own.
const exportStarOverrides = (map: LayerMap): OxlintOverride[] => {
  const files = [
    ...map.entered.map((layer) => `src/${layer}/*/index.ts`),
    ...map.enteredWhole.map((layer) => `src/${layer}/index.ts`),
  ];

  return files.length === 0
    ? []
    : [{ files, plugins: ["oxc"], rules: { "oxc/no-barrel-file": ["error", { threshold: 0 }] } }];
};

export const layerOverrides = (map: LayerMap): OxlintOverride[] => {
  check(map);

  const { paired } = map;
  const layers = Object.keys(map.layers).map((layer) =>
    layer === paired?.layer
      ? override(map, {
          path: `src/${layer}/`,
          label: `A folder of src/${layer}/ that ${paired.config} pairs with nothing`,
          layer,
          pairs: [],
          above: [],
          deep: [],
        })
      : override(map, importerOf(map, `src/${layer}/`)),
  );
  // A folder a lower Layer imports, such as `modules/cities` for `db`, gets its own override too.
  const prefix = `${paired?.layer ?? ""}/`;
  const named = Object.values(map.layers)
    .flat()
    .filter((name) => name.startsWith(prefix))
    .map((name) => name.slice(prefix.length));
  const pairs = [...new Set([...Object.keys(paired?.pairs ?? {}), ...named])].map((folder) =>
    override(map, importerOf(map, `src/${paired?.layer ?? ""}/${folder}/`)),
  );
  // The folder that owns a package is the one override that leaves it out of the ban. A folder
  // inside another comes after it, so its own override wins.
  const owners = [...new Set(Object.values(map.owners))]
    .sort((a, b) => a.length - b.length)
    .map((owner) => {
      if (!owner.endsWith("/")) {
        throw new Error(`owners names a folder with its trailing /: ${owner}`);
      }

      // A whole Layer's override would replace the Layer's own and those of its pairs.
      const [, layer = "", folder = ""] = plainPath(owner, "owners").split("/");

      if (!Object.hasOwn(map.layers, layer) || folder === "") {
        throw new Error(`owners names a folder inside a Layer of the map: ${owner}`);
      }

      return override(map, importerOf(map, owner));
    });
  // A file of both lists gets one override, which would otherwise replace the other.
  const deepImports = Object.entries(map.deepImports ?? {}).map(([file, paths]) => ({
    ...deepImporter(map, file, paths),
    wrapsButton: map.buttonWrappers?.includes(file) === true,
  }));
  const wrappers = (map.buttonWrappers ?? [])
    .filter((file) => !Object.hasOwn(map.deepImports ?? {}, file))
    .map((file) => ({ ...fileImporter(map, file, "buttonWrappers"), wrapsButton: true }));
  const files = [...deepImports, ...wrappers].map((importer) => override(map, importer));

  return [...layers, ...pairs, ...owners, ...files, ...exportStarOverrides(map)];
};

export type PackageCandidates = {
  /** Each Package candidate's folder of `src/`, with its trailing `/`. */
  readonly folders: readonly string[];
  /** A package and the one folder of `src/` that imports it, as `layerOverrides` takes it. */
  readonly owners: Owners;
  /** The doc of the import rules, named in the messages. */
  readonly docs: string;
};

/**
 * The override of each Package candidate: it imports nothing from the app (`@/…` or a `../…` path).
 * It replaces the Layers' whole rule, so it holds the import and owner bans too; put it after
 * `layerOverrides`.
 */
export const packageCandidateOverrides = (candidates: PackageCandidates): OxlintOverride[] =>
  candidates.folders.map((folder) => {
    if (!folder.endsWith("/")) {
      throw new Error(`packageCandidateOverrides names a folder with its trailing /: ${folder}`);
    }

    const bans = importBans();

    return {
      files: [`${folder}**`],
      rules: {
        "no-restricted-imports": [
          "error",
          {
            paths: bans.paths,
            patterns: [
              ...bans.patterns,
              {
                // `@/`, or a relative path with any `..`, such as `./../x` or `./sub/../../x`.
                regex: "^(@/|\\.\\.(/|$)|\\.\\.?/(.*/)?\\.\\.(/|$))",
                message: `A Package candidate imports nothing from the app: take it through create<Name>'s options (${candidates.docs}).`,
              },
              ...ownerPatterns(candidates.owners, folder, candidates.docs),
            ],
          },
        ],
      },
    };
  });
