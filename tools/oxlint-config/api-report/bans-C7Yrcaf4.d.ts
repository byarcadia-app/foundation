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
/** One entry of `no-restricted-properties`. */
type RestrictedProperty = {
  object: string;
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
/**
 * heroui-native's `Button`, Reanimated's `runOnJS` and `runOnUI`, drizzle's `useLiveQuery` and code
 * from `references/`, for an app's own `no-restricted-imports` entry to spread. Each call returns
 * new arrays.
 */
declare const importBans: (options?: ImportBansOptions) => ImportBans;
/** `StyleSheet.create`, for an app's own `no-restricted-properties` entry to spread. */
declare const propertyBans: () => RestrictedProperty[];
export { RestrictedProperty as a, RestrictedPath as i, ImportBansOptions as n, importBans as o, Pattern as r, propertyBans as s, ImportBans as t };