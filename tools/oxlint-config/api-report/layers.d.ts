import { OxlintOverride } from "oxlint";
import { r as Pattern } from "./bans-5f54172a.js";
type NamedPair = {
  readonly folder: string;
  readonly importNames: readonly string[];
};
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
/**
 * The ban on each package of `owners` outside its folder, for the files under `path`; a folder that
 * owns a package, or a file in one, imports it.
 */
export declare const ownerPatterns: (owners: Owners, path: string, docs: string) => Pattern[];
export declare const layerOverrides: (map: LayerMap) => OxlintOverride[];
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
export declare const packageCandidateOverrides: (candidates: PackageCandidates) => OxlintOverride[];
export type { Pattern };