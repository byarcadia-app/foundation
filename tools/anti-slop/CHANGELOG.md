# @byarcadia-app/anti-slop

## 0.11.0

### Minor Changes

- cb39e62: Adds `no-component-as-navigator-function`, which refuses a component given by name where Expo Router
  calls a function, such as `screenLayout` or the `header` option. Its hooks run as the navigator's, and
  the app crashes when their count changes. Pass a render function instead:

  ```diff
  - <Stack screenLayout={SheetLayout} />
  + <Stack screenLayout={(props) => <SheetLayout {...props} />} />
  ```

## 0.10.1

### Patch Changes

- fbf1d4b: The tarball ships `CHANGELOG.md`, so the breaks of a bump read in `node_modules`.

## 0.10.0

### Minor Changes

- 6c8e7d5: **Breaking:** the plugin runs on oxlint 1.98.0, the version Vite+ 1.11.1 pins. Its `oxlint` peer and its `@oxlint/plugins` dependency move from 1.93.0 to 1.98.0, so a Consumer App moves `oxlint`, or Vite+, with it.

  ```diff
  - "oxlint": "1.93.0"
  + "oxlint": "1.98.0"
  ```

## 0.9.2

### Patch Changes

- a3245a2: The README's "Bans oxlint covers" points at `@byarcadia-app/oxlint-config`, whose preset and `layerOverrides` carry the five native bans and their messages, and whose `importBans()` and `propertyBans()` an app's own entry spreads.

## 0.9.1

### Patch Changes

- 1e4d86e: The npm page links to the repository's issues, where a bug or a change is reported. The release carries npm provenance: the registry shows the commit and the workflow run it was built from.

## 0.9.0

### Minor Changes

- d875e2c: A new rule, `no-raw-color`, keeps an app's colours on its theme. It reports a hex or a colour
  function, such as `rgb()` or `oklch()`, in any string or template outside the app's palette file. Its
  one option, `palette`, is that file's path from the app's root, and the message names it. Without
  it, the rule reports every file. The change breaks no app: like every rule here, it stays off until
  the app lists it:

  ```json
  { "anti-slop/no-raw-color": ["error", { "palette": "src/theme/palette.ts" }] }
  ```

### Patch Changes

- b09ae6e: `CapsuleButton` is a text button in a 36 pt capsule on iOS 26 Liquid Glass, for chrome that carries
  a word, such as a "Now" that brings a view back to the present. It takes the gates `IconButton`
  takes, both of expo-glass-effect's and Reduce Transparency, and is HeroUI's `Button` where glass
  cannot render. `default` is untinted glass behind a hairline with the label in the accent colour;
  `accent` tints the glass. A 4 pt `hitSlop` takes the tap target to 44 pt where the parent leaves
  room for it. anti-slop's `no-glass-view-outside-icon-button` names `CapsuleButton` in its message.
  Nothing breaks.

## 0.8.0

### Minor Changes

- 3a0b7bb: `max-ternary-depth` reports a ternary nested more than two levels deep. A ternary inside another passes; a third level is reported once, at the outermost ternary. The chain runs on through parentheses, `as`, `satisfies`, `!` and `<T>`, and a ternary inside a call, a function or JSX starts its own count. Like every rule here, it stays off until the app lists it:

  ```json
  "anti-slop/max-ternary-depth": "error"
  ```

- b93383d: **Breaking:** the `oxlint` peer is 1.93.0, the oxlint that Vite+ 1.6.0 ships, and drops 1.91.0. An app moves its `oxlint`, or its `vite-plus`, with the Tool.

  ```diff
  - "oxlint": "1.91.0"
  + "oxlint": "1.93.0"
  ```

## 0.7.0

### Minor Changes

- d951730: **Breaking:** the plugin runs on oxlint 1.91.0, the version Vite+ 1.5.0 pins. Its `oxlint` peer and its `@oxlint/plugins` dependency move from 1.89.0 to 1.91.0, so a Consumer App moves `oxlint`, or Vite+, with it.

  ```diff
  - "oxlint": "1.89.0"
  + "oxlint": "1.91.0"
  ```

## 0.6.0

### Minor Changes

- 791fcae: **Breaking:** anti-slop holds only the rules oxlint cannot express. `no-stylesheet-create`, `no-live-query`, `no-reanimated-run-on`, `no-reference-import`, `no-manual-memoization` and `no-heroui-button-outside-button` leave the plugin: each is a config entry with a message on oxlint's `no-restricted-imports` or `no-restricted-properties` (README, "Bans oxlint covers"). `no-conditional-empty-object-spread`, `no-known-value-widening`, `no-shape-in-symbol-names` and `no-cross-platform-branch` are no longer registered. `no-hardcoded-jsx-text` reports only strings, templates and concatenations in braces; text between tags is `react/jsx-no-literals`.

  ```diff
  - "anti-slop/no-stylesheet-create": "error",
  + "no-restricted-properties": ["error", { "object": "StyleSheet", "property": "create", "message": "…" }],

  - "anti-slop/no-live-query": "error",
  + "no-restricted-imports": ["error", { "patterns": [{ "group": ["drizzle-orm/expo-sqlite", "drizzle-orm/expo-sqlite/*"], "importNames": ["useLiveQuery"], "message": "…" }] }],
  ```

  A native entry refuses `import * as NS` of a restricted module whole and does not see `require` or `await import()`.

## 0.5.0

### Minor Changes

- f9ef047: Two new rules hold an app to the components `@byarcadia-app/ui` exports:

  - `no-glass-view-outside-icon-button` reports expo-glass-effect's `GlassView`. It crashes on render
    on iOS 26 betas that ship without the glass API (expo/expo#40911), and below iOS 26 it draws a
    transparent view. `ui`'s `IconButton` and `GlassChromeDisc` check both gates and draw a fallback;
    the app hands `import * as GlassEffect from "expo-glass-effect"` to `UiProvider` whole, which
    passes.
  - `no-heroui-button-outside-button` reports heroui-native's `Button`. `ui`'s `Button` is HeroUI's,
    its props untouched, with the light haptic every filled button plays on a press.

  Each reports its export imported by name, read off a namespace or a `require`, destructured,
  rendered as `<Namespace.Export>`, and re-exported, `export *` included. Both stay off until the
  app's config lists them:

  ```json
  {
    "anti-slop/no-glass-view-outside-icon-button": "error",
    "anti-slop/no-heroui-button-outside-button": "error"
  }
  ```

## 0.4.0

### Minor Changes

- e4a9a2a: `no-database-open-outside-client` reports `openDatabaseAsync` and `SQLiteProvider` as it reports
  `openDatabaseSync`, in any file but the one `owner` names. `SQLiteProvider` opens its database
  through `openDatabaseAsync`. In an app that turns the rule on, a file that imports either outside
  the owner fails lint. `deserializeDatabaseSync` and `deserializeDatabaseAsync` pass: they open an
  in-memory database.

  The message says what a second open does. expo-sqlite gives it the connection it already holds
  while the database path and options match. With other options or `useNewConnection`, it opens a
  second connection, without the owner's per-connection pragmas, foreign keys among them.

## 0.3.0

### Minor Changes

- cb88c81: A new rule, `no-database-open-outside-client`, keeps an app to one connection per database file. It
  reports expo-sqlite's `openDatabaseSync` in any file but the one that owns the connection. It sees
  an import by name, a namespace import, `require`, `import()` and a re-export. Its one option,
  `owner`, is that file's path from the app's root, `src/db/client.ts` by default, and the message
  names it:

  ```json
  { "anti-slop/no-database-open-outside-client": ["error", { "owner": "app/db.ts" }] }
  ```

## 0.2.0

### Minor Changes

- fea860c: **Breaking:** anti-slop runs on oxlint 1.89.0 exactly, the oxlint inside `vite-plus` 1.4.0. A
  Consumer App moves its `oxlint`, or its `vite-plus`, with the Tool, in one commit.

  ```diff
  - "oxlint": "1.88.0"
  + "oxlint": "1.89.0"
  ```

## 0.1.0

### Minor Changes

- e4e8c83: First release. The `anti-slop` oxlint JS plugin, for a Consumer App to install as a dev dependency
  in place of a vendored copy: 16 rules vendored from dmmulroy/anti-slop and 19 of Foundation's own,
  each off until the app's config turns it on as `anti-slop/<rule>`. It runs on oxlint 1.88.0 exactly,
  an optional peer that an app on Vite+ leaves out.
