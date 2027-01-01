// The bans of a byArcadia app that oxlint's own rules express, and the one home of their messages.
// Foundation's root `vite.config.ts` and `restricted-imports.ts` spread them for its own code.

/** One entry of the `paths` of `no-restricted-imports`. */
export type RestrictedPath = {
  name: string;
  importNames?: string[];
  allowImportNames?: string[];
  message: string;
};

/** One entry of the `patterns` of `no-restricted-imports`. */
export type Pattern =
  | { group: string[]; importNames?: string[]; message: string }
  | { regex: string; message: string };

/** One entry of `no-restricted-properties`: a member of one object, or of any without `object`. */
export type RestrictedProperty = { object?: string; property: string; message: string };

/** The bans of `no-restricted-imports`, as its options take them. */
export type ImportBans = { paths: RestrictedPath[]; patterns: Pattern[] };

/** Which bans a file is out of. */
export type ImportBansOptions = {
  /** The file wraps heroui-native's `Button` into the app's own, so it imports it. */
  readonly wrapsButton?: boolean;
};

/** Which property bans a file is out of. */
export type PropertyBansOptions = {
  /** The files run in Node and never on the app's engine, such as tests and build scripts. */
  readonly runsInNode?: boolean;
};

const button: RestrictedPath = {
  name: "heroui-native",
  importNames: ["Button"],
  message:
    "Import `Button` from `@byarcadia-app/ui` instead. It is HeroUI's own `Button`, its props untouched, with the light haptic every filled button plays on a press; HeroUI's stays silent while every other button taps. An icon-only button is `ui`'s `IconButton`, which plays its own.",
};

const scheduling = (name: string, replacement: string): RestrictedPath => ({
  name: "react-native-reanimated",
  importNames: [name],
  message: `\`${name}\` is Reanimated's superseded scheduling API. Use \`${replacement}\` from \`react-native-worklets\` instead. Guides and agent skills teach \`${name}\`; translate such code rather than copy it.`,
});

/**
 * heroui-native's `Button`, Reanimated's `runOnJS` and `runOnUI`, drizzle's `useLiveQuery` and code
 * from `references/`, for an app's own `no-restricted-imports` entry to spread. Each call returns
 * new arrays.
 */
export const importBans = (options: ImportBansOptions = {}): ImportBans => ({
  paths: [
    ...(options.wrapsButton === true ? [] : [button]),
    scheduling("runOnJS", "scheduleOnRN"),
    scheduling("runOnUI", "scheduleOnUI"),
  ],
  patterns: [
    {
      group: ["drizzle-orm/expo-sqlite", "drizzle-orm/expo-sqlite/*"],
      importNames: ["useLiveQuery"],
      message:
        "Reactivity here is TanStack Query over Drizzle, not drizzle's `useLiveQuery`. Two reactivity systems over one database keep two caches that disagree, and a screen shows whichever one it happens to read. Read through the app's query hooks instead.",
    },
    {
      regex: "(^|/)references/",
      message:
        "`references/` holds repositories cloned for reading: nothing there is built, linted, type-checked or shipped, and the next sync moves that code without a diff in this repository. Write what you need again here.",
    },
  ],
});

const toSorted: RestrictedProperty = {
  property: "toSorted",
  message:
    "The Hermes that React Native ships lacks `toSorted`, so it type-checks and then throws on a device. Copy the array and sort the copy: `[...items].sort(compare)`.",
};

/**
 * `StyleSheet.create` and `toSorted`, for an app's own `no-restricted-properties` entry to spread.
 * With `runsInNode`, the `toSorted` ban is left out. Each call returns a new array.
 */
export const propertyBans = (options: PropertyBansOptions = {}): RestrictedProperty[] => [
  ...(options.runsInNode === true ? [] : [toSorted]),
  {
    object: "StyleSheet",
    property: "create",
    message:
      "Styling is Uniwind `className` with semantic tokens. A `StyleSheet.create` block carries no token, variant or color scheme, and it hides the node's styling from anyone reading its class. Keep the `style` prop for what a class cannot express; `StyleSheet.absoluteFill` and `StyleSheet.hairlineWidth` stay legal.",
  },
];
