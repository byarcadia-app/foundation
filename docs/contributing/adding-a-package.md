# Adding a Package

A Package starts as a copy of the template, `templates/package/`:

```sh
pnpm new-package <name>
```

The copy, `packages/<name>/`, is a private Package named `@byarcadia-app/<name>` that passes
`pnpm check` before its first edit ([`new-package`](../../tools/new-package/README.md#usage)). It holds
the `package.json` fields, `imports` and `exports` of every Package, a `tsconfig.json` that
references one config for `src` and one for the tests, a `vite.config.ts` whose `pack` spreads
`base` from `../../pack.base.ts`, a `src/` with one unit folder and its test beside the entry, a
README skeleton, and a Package skill with one Topic file. Its group and Primitives go into
`.ai/primitives.json`. CI copies the template and runs the Gate on the copy, so the template stays
one the Gate accepts. From the copy:

1. Replace the `example/` unit, its test, its Topic file, its row in the README's Exports table and
   its Primitive with the Package's API, and name the Topic file after the task it covers. Each unit gets a folder of its own
   ([Layout](../../CODING_STANDARDS.md#layout)). Code reaches a parent directory as
   `#src/paywall/use-offerings.ts`, never as `../`, and every relative or `#` specifier carries its
   extension; lint enforces both. A file beside the importer is imported as `./name.ts`,
   never through its `imports` alias (`#src/name.ts` from `src/`, `#test/name.ts` from `test/`); lint
   enforces that too. A `test/` directory takes a `#test/*` entry in `imports`. `tsconfig.src.json`
   extends `../../tsconfig.package.json`. `tsconfig.test.json` extends
   `../../tsconfig.package.node-tests.json`, or `../../tsconfig.package.dom-tests.json` when the
   tests need the DOM types, as happy-dom tests do. Each adds only what the Package alone needs, such as `types` or
   `paths`: the type check uses the options of the config that includes a file.
2. Fill the README skeleton, section by section ([The README outline](#the-readme-outline)). Open
   the summary of its Primitive with what the Package does.
3. Declare React, React Native and native modules as `peerDependencies`; the build refuses to
   bundle anything from `node_modules`. Their `devDependencies` take the version the `catalog` of
   `pnpm-workspace.yaml` pins, as `catalog:`. React's and React Native's follow the oldest Expo SDK
   the Packages support ([The versions a Package is tested on](#the-versions-a-package-is-tested-on)).
4. When a Consumer App's tests need a fake of the Package's native peer, one that ships native code
   for iOS or Android, ship it as a `./testing` entry ([Test fakes](#test-fakes)):
   `src/testing/index.ts`, a second `entry` of its `pack`. The app's test config points the
   peer's name at it, and so does the Package's own. So the entry imports only types from the native
   peer it fakes: a value import would resolve to the entry itself. Lint
   holds it. `database`'s `open-test-db.ts` imports `drizzle-orm` values, rightly: `drizzle-orm` is
   no native peer. It imports no test
   runner either, and the build refuses one as it refuses any undeclared dependency. The Testing
   docs of `payments` show the setup. A peer that ships its own test mock, such as
   `react-native-reanimated`, gets no fake: the app's tests swap it for that mock, and the Package's
   docs list what it calls, as `ui`'s do. A peer of plain JavaScript, such as
   `uniwind`, is no native peer and gets no fake either: a fake of the Package's calls alone cannot
   stand in for it, and the Package's docs list what it calls, as `ui`'s do.
   A `./testing` entry may also hold what the app's tests call directly on Node, as `database`'s
   `openTestDb` does: a `tsconfig.testing.json` extends `../../tsconfig.package.json` and checks it
   with Node's types, and its `pack` keeps
   `node:` imports external.
5. After a change to the entries, run `pnpm build` and commit the `exports` the build writes into
   `package.json`.
6. The Package stays private while its release is not decided; the release pipeline skips a private
   Package. Once it is not, drop `private`, run `pnpm api-report --update` and commit its
   `api-report/` (see [The API report](releasing.md#the-api-report)). Each of its peers goes into the catalog.
   The Package and `tools/bundle-check` both list it as `catalog:` in their `devDependencies`. So
   the release's Metro bundle resolves the version the Package's tests run
   ([`bundle-check`](../../tools/bundle-check/README.md#the-fixture)).
7. Write its Package skill: `skills/byarcadia-app-<name>/SKILL.md` and its Topic files (see
   [A Package skill](#a-package-skill)). Each unit's Primitive points at the Topic file that
   documents it.
8. In its README and Package skill, install each Expo SDK module, an `expo-*` package, with
   `pnpm expo install`, so its version follows the app's Expo SDK, and every other dependency with
   `pnpm add`. The Gate fails on a `pnpm add`, `pnpm i` or `pnpm install` of an `expo-*` module
   ([The Gate](commands.md#the-gate)).

## The README outline

Every Package README, and the template's, opens with a title and a paragraph on what the Package
does for an Expo app: the vendor SDK it builds on, what the app passes in, and what it gets back.
The README is the entry page, within 12288 bytes (`markdown-budget`); each export is documented once,
in a Topic file of the Package skill
([ADR 0020](../adr/0020-package-docs-live-in-topic-files-of-the-package-skill.md)). Its sections
follow, in this order:

| section          | holds                                                                                                                                       |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `## Install`     | the `pnpm add` line                                                                                                                         |
| `## Peers`       | the table of peer dependencies and their ranges                                                                                             |
| `## Setup`       | the app installs and initializes the vendor SDK once, then passes it in ([ADR 0007](../adr/0007-the-consumer-app-owns-every-vendor-sdk.md)) |
| `## Exports`     | a table of every export: its name, one sentence on what it does, and a link to its Topic file; exports of one job may share a row           |
| `## Errors`      | each error the Package throws or passes to `onError`: whether the app reports it or shows it, and the message                               |
| `## Testing`     | one paragraph on what an app's tests use, the `./testing` entry or a fake of their own, and a link to the Topic file that shows it          |
| `## Agent skill` | the skill the tarball ships                                                                                                                 |
| `## Source`      | the Source App's commit, as plain text, and the files the code is read from ([ADR 0013](../adr/0013-daylight-arc-is-the-source-app.md))     |
| `## License`     | `MIT`                                                                                                                                       |

A README keeps a section it has nothing to say for, with one line that says so.

An example in a README or a skill names its file by its path in the Layers of a Consumer App, such
as `// src/infra/storage/index.ts`, and imports what another example names or what the Layers hold
([ADR 0012](../adr/0012-consumer-apps-lay-out-src-in-layers.md)). The ADR's Consequences say how an
import is written. The `## Source` section keeps the Source App's own paths.

## Test fakes

Who uses a fake decides where it lives:

- a Consumer App's tests need it: `src/testing/`, behind a `./testing` entry in `exports`;
- only the Package's own tests use it: `test/`, which never ships.

## The versions a Package is tested on

A Package is tested on what a Consumer App on the oldest supported Expo SDK runs. That SDK is 58.
Its React Native, 0.88, is the floor of every `react-native` peer. The `catalog` of
`pnpm-workspace.yaml` pins `react`, `react-dom`, `react-native` and `react-native-reanimated` at the
exact versions that `bundledNativeModules.json` in SDK 58's `expo` package names. It holds
`@types/react` and `@types/react-dom` on that SDK's React minor, 19.3. It holds `expo`, `expo-blur`,
`expo-router` and `expo-sqlite` on SDK 58. It holds six peers of `ui` or of `heroui-native`, and
`error-reporting`'s peer `@sentry/react-native`, on SDK 58 too. `bundledNativeModules.json` pins
`react-native-keyboard-controller`, `react-native-svg` and `react-native-worklets` exactly, and the
catalog takes those versions. `bundledNativeModules.json` names a `~` range for
`react-native-gesture-handler`, `react-native-safe-area-context`, `react-native-screens`, the three
Expo modules and `@sentry/react-native`, and the catalog takes a version within it.

A unit that lists one of the seventeen in its `devDependencies` takes it as `catalog:`, whether or
not it has a `react-native` peer. `pnpm pack` writes the concrete version into the packed
`package.json`. `pnpm catalog-check` ([`catalog-check`](../../tools/catalog-check/README.md)) fails when a `package.json` pins a
dependency the catalog holds instead of taking it as `catalog:`, and when a catalog version lies
outside a `peerDependencies` range of a Package or Tool that names it.

The tests run on that React. Where a Package's tests swap React Native or Reanimated for a
stand-in under `test/`, the pinned version reaches the type check only, through the declarations
it ships.

Dependabot never moves `react`, `react-dom`, `react-native` or `react-native-reanimated`
(`.github/dependabot.yml`), nor the three peers `bundledNativeModules.json` pins exactly. It moves
the two type packages, `expo` and each dependency with a `~` range by a patch only, but for
`expo-router`, which it never moves: a later patch of it asks for a newer `@expo/ui` than
`expo-widgets` takes.
`pnpm catalog-check` fails when a rule for one of the seventeen differs from these.

When the oldest supported SDK changes, one change moves the seventeen in the catalog to the new
SDK's versions. The same change raises each `react-native` peer to that SDK's React Native. A peer
range that drops a version is breaking, so each Package it moves takes a changeset
([Writing a changeset](releasing.md#writing-a-changeset)).

`error-reporting` peers on `@sentry/react-native` `^8.0.0`. SDK 58, the oldest supported SDK, pins
`@sentry/react-native` to `~8.28.0`, inside that range, so Expo's version check needs no
`expo.install.exclude` entry. A new Sentry major moves by hand, with the peer.

## A Package skill

A Package ships a Package skill ([GLOSSARY.md](../../GLOSSARY.md)) for the coding agent of a
Consumer App that installs it, inside its tarball, so the skill matches the installed version; `payments` ships the first.
`skills/<skill>/SKILL.md` is where the `skills` CLI's `sync` and TanStack Intent look for one in
`node_modules`. The README's Agent skill section tells the app to run
`pnpm dlx skills@1.10.0 sync -a claude-code -y`. The skill is named `byarcadia-app-<name>`, after the Package, so its name
stays apart from the app's own skills; `agent-skills` ships skills that set up no Package, such as
`byarcadia-app-design` and `byarcadia-app-stack-rules`. A Package skill says:

- when to reach for the Package, and when to call the vendor SDK directly;
- how to set it up in an Expo Router app, where the app owns the SDK and its init (ADR 0007);
- where each file goes: in the Layers of ADR 0012, or where an app with a layout of its own keeps
  that kind of file, never moving one the app has;
- which of its errors the app reports and which it shows, and how each becomes a message;
- how to migrate between versions: by the **Breaking:** entries of `CHANGELOG.md`, which `files`
  ships beside it;
- which Topic file to open for which task, one pointer line per file.

`SKILL.md` repeats four README sections, Install, Peers, Setup and Errors, between markers that
`pnpm exec dw-sdlc check skill-sections --write` fills; the Gate's `skill-sections` Check fails when
one differs from the README ([The Gate](commands.md#the-gate)).
A Primitive's docs in `.ai/primitives.json` name each of the four. Edit the README, never the copy.
An anchor link in a copied section targets a heading that both files hold, and the section names a
Topic file as plain text: its relative path differs between the two. The template's skill shows the
shape.

A `SKILL.md` stays within 24576 bytes, the Gate's `markdown-budget` Check. Where it would pass that,
what only one task needs moves to the Topic file of that task.

So that an agent working in foundation reads and tries the skill before it ships, the Package adds
a link `.claude/skills/byarcadia-app-<name>` to `../../packages/<name>/skills/byarcadia-app-<name>`.
The `agents-map` Check accepts it through its `workspaceSkills` option
([The Gate](commands.md#the-gate)).

### Topic files

The docs of each export live in a Topic file, `skills/<skill>/references/<topic>.md`, one level deep
([ADR 0020](../adr/0020-package-docs-live-in-topic-files-of-the-package-skill.md)). Every Package
with exports has at least one.

- A Topic file covers one task of the app, such as the swipe pager or the haptics of `ui`, and the
  exports that task uses. It is cut by task, never by export, and one that mixes two tasks is split.
- It says what each export takes and returns, and the cases a caller meets.
- It holds no README markers: it is the source of what it says.
- Its pointer line in `SKILL.md` says when to open it.
- It links to a section of another Topic file by a relative link.
- It stays within 24576 bytes (`markdown-budget`); one that would pass that is split by task.
- One over 100 lines opens with a table of contents.
