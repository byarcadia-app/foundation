/** One entry of the `paths` of `no-restricted-imports`. */
type RestrictedPath = {
  name: string;
  importNames?: string[];
  allowImportNames?: string[];
  message: string;
};
/** One entry of the `patterns` of `no-restricted-imports`. */
type Pattern = {
  group: string[];
  importNames?: string[];
  message: string;
} | {
  regex: string;
  message: string;
};
/** One entry of `no-restricted-properties`: a member of one object, or of any without `object`. */
type RestrictedProperty = {
  object?: string;
  property: string;
  message: string;
};
/** The bans of `no-restricted-imports`, as its options take them. */
type ImportBans = {
  paths: RestrictedPath[];
  patterns: Pattern[];
};
/** Which bans a file is out of. */
type ImportBansOptions = {
  /** The file wraps heroui-native's `Button` into the app's own, so it imports it. */
  readonly wrapsButton?: boolean;
};
/** Which property bans a file is out of. */
type PropertyBansOptions = {
  /** The files run in Node and never on the app's engine, such as tests and build scripts. */
  readonly runsInNode?: boolean;
};
/**
 * heroui-native's `Button`, Reanimated's `runOnJS` and `runOnUI`, drizzle's `useLiveQuery` and code
 * from `references/`, for an app's own `no-restricted-imports` entry to spread. Each call returns
 * new arrays.
 */
declare const importBans: (options?: ImportBansOptions) => ImportBans;
/**
 * `StyleSheet.create` and `toSorted`, for an app's own `no-restricted-properties` entry to spread.
 * With `runsInNode`, the `toSorted` ban is left out. Each call returns a new array.
 */
declare const propertyBans: (options?: PropertyBansOptions) => RestrictedProperty[];
export { RestrictedPath as a, propertyBans as c, PropertyBansOptions as i, ImportBansOptions as n, RestrictedProperty as o, Pattern as r, importBans as s, ImportBans as t };