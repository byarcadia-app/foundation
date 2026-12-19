# Coding standards

The rules a Review holds a change to. Lint, `tsconfig` and the [Gate](GLOSSARY.md) hold the mechanical
rules ([`vite.config.ts`](vite.config.ts), [the Gate](docs/contributing/commands.md#the-gate)); a
rule here is a judgement call only a reader makes. The [ADRs](docs/adr/) give the reasons. A new
rule comes through `/retro`.

## Callbacks and vendor SDKs

- A Package settles its own result before it calls a callback the app passed in; a throw from the
  callback goes to `onError` or is rethrown on a later task
  ([ADR 0007](docs/adr/0007-the-consumer-app-owns-every-vendor-sdk.md)).
- Each call site of an app callback has a test with a throwing callback
  ([ADR 0007](docs/adr/0007-the-consumer-app-owns-every-vendor-sdk.md)).
- A Package declares a vendor SDK a peer and takes its configured client; it takes the whole module
  only when the SDK's own peer is all of `expo`
  ([ADR 0007](docs/adr/0007-the-consumer-app-owns-every-vendor-sdk.md)).
- What belongs to one app (copy, storage keys, routes, brand) is a parameter
  ([ADR 0006](docs/adr/0006-apps-reuse-code-through-packages.md)).

## Types and data

- Data a Package keeps, returns or hands on, and the JSON a Tool reads, is parsed with a zod schema;
  a type predicate only narrows ([ADR 0009](docs/adr/0009-foundation-parses-with-zod.md)).
- A state with more than one shape is a discriminated union, never a boolean beside optional fields.
- A type guard checks every field its predicate claims.
- An id that crosses a boundary takes a branded type.

## Components

A component of `ui` builds on HeroUI Native and shapes its props the way HeroUI does
([ADR 0011](docs/adr/0011-ui-adds-to-heroui-native-what-grateful-me-built-on-it.md)). Read
[HeroUI's docs for agents](https://heroui.com/native/llms.txt), or the `heroui-native` Reference at
the installed version, before you add or change a prop.

- A look is a `variant` with plain-word values, such as `"default" | "link"`; a part takes its own
  `className`.
- A colour is a theme token the app's `global.css` sets, never a value in the component: a HeroUI
  token when one fits, such as `link`, `accent` or `muted`.
- A part HeroUI draws stays HeroUI's by default. When an app's look needs another one, a Package may
  take it through a slot, as the `chevron` of the Acknowledgements lists replaces the one
  `ListGroup.ItemSuffix` draws.

## Tests, comments and names

- A test drives the unit through its public API, with fakes at the native boundary; a bug fix
  carries a regression test ([ADR 0006](docs/adr/0006-apps-reuse-code-through-packages.md)).
- A comment says what the code cannot.
- Names use [`GLOSSARY.md`](GLOSSARY.md) terms, and a change that contradicts an ADR says so.

## Layout

- Each file of a Package's `src/` lives in the folder of its unit, named for what the unit is to the
  app, as `screen/`, `buttons/` and `settings/` are in `ui`. The root of `src/` holds the entry and
  its test, nothing else. A new unit gets a folder, not a flat file beside the entry. The rule holds
  for every Package, however small.
- No folder is named for a kind of file, such as `hooks/`, `types/` or `utils/`.
- A type lives in the unit that defines it, never in a file of shared types.
- A Package's errors and its report policy are a unit of their own, `errors/`, not a kind of file.
- The folder of an extra entry, such as `testing/`, `metro/` or `react/`, is named for that entry of
  `exports`.
- A test fake goes in `src/testing/` or `test/` by who uses it
  ([Test fakes](docs/contributing/adding-a-package.md#test-fakes)).

## Docs and releases

- A Package skill covers when to use it, setup, errors and migration, and documents each export once,
  in a Topic file the README links to
  ([ADR 0020](docs/adr/0020-package-docs-live-in-topic-files-of-the-package-skill.md)).
- A changeset says whether the change breaks.

## Authoring standards

Each one has a single home; follow it.

- A Package: [`adding-a-package.md`](docs/contributing/adding-a-package.md).
- A Tool, units listed through `listUnits` included: [`adding-a-tool.md`](docs/contributing/adding-a-tool.md).
- An ADR, the Consequences rule included: [`domain.md`](docs/agents/domain.md#adr-consequences).
- A changeset: [`releasing.md`](docs/contributing/releasing.md#writing-a-changeset).
- A pull request body: [the template](.github/PULL_REQUEST_TEMPLATE.md).
- A doc gets a Task Router row or a [Primitive](GLOSSARY.md)'s docs entry; extend an existing doc
  before you add one.
