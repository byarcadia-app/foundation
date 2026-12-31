---
status: accepted
---

# Consumer Apps lay out `src/` in Layers

A Consumer App keeps its code under `src/` in eight Layers, and every Package README and Package skill shows its examples in them, so the next app and its agent put a file in the right place from the start:

```
src/
  app/           Expo Router routes
  providers/     app-wide React providers (UiProvider, QueryClientProvider)
  modules/       features and product logic, one folder each, entered through its index.ts
  db/            the database layer (schema, migrations, queries, hooks, client, gate)
  shared/        what two or more modules use, one folder per topic, no product logic
  infra/         one folder per SDK or Package wired for the whole app, entered through its index.ts
  localization/  index.ts, i18n.ts, types.ts, <language>/<namespace>.json
  config/        env and app constants
```

A Layer imports only from the Layers below it: `app` > `providers` > `modules` > `shared` > `infra` > `config`, `localization`. `localization` and `config` import nothing from the Layers above them, and `infra` never imports `modules`. `db` sits under `modules` and imports `infra`, `config` and `localization`; the one import that goes up is the product logic a query needs from a module, such as a type or a rule the module owns. `shared` and `db` import nothing from each other.

Code goes where the code that imports it is, never where its file name points:

- Code one module uses stays in that module.
- Code that wires an SDK or a Package for the whole app goes in `infra/<name>/`, such as `infra/storage/` or `infra/error-reporting/`. The Sentry init is a file of its own there, `infra/error-reporting/init.ts`, which the root layout imports first.
- `infra/<name>/` creates an SDK's client, and `providers/` wraps the app with it only when React needs that client, such as `QueryClientProvider`. Sentry and PostHog need no wrapper with Foundation's Packages: the READMEs of `@byarcadia-app/error-reporting` and `@byarcadia-app/analytics` say why.
- Code that wires a Package for one feature and holds that feature's logic goes in that feature's module, such as the reminders in `modules/reminders/`.
- UI, a hook or a helper that two or more modules use goes in `shared/`. It may show a term of the product, and it decides nothing about it: a rule stays in a module.
- Product logic stays in `modules/` even when every screen uses it. In doubt, the module.

Code that others import enters through an `index.ts` where the folder has files of its own to keep private, and file by file where every file is public:

- Each folder of `modules/` and `infra/` is entered through its own `index.ts`, such as `@/modules/reminders` or `@/infra/storage`.
- `db/`, `config/` and `localization/` are each entered through one `index.ts`, such as `@/db`, `@/config` or `@/localization`. A test may read a translation bundle of `localization/` directly.
- `shared/` and `providers/` have no `index.ts` and are imported file by file, such as `@/shared/time/use-now`. Their files are independent and all public, so an `index.ts` would hide nothing and would load every file for one import.
- An `index.ts` another Layer enters through names each export, never `export *`, so the file itself lists what the Layer offers.

A folder of `modules/` is laid out by topic, one use case each, as a Package is ([Layout](../../CODING_STANDARDS.md#layout)), and so are `infra/<name>/` and `shared/`:

- A module with one use case is flat. A second one gives each a folder from the start, such as `modules/playback/search/`.
- A folder is named for its topic, never for a kind of file, such as `hooks/` or `utils/`.
- A file about one topic lies in that topic, also when another topic imports it.
- The root of a module holds `index.ts`, its main screen with its parts, and what no single topic owns. `shared/` holds no file outside a topic.
- Folders go one level deep and have no `index.ts`: topics import each other's files by `../`, and the module keeps one entry.

The app keeps one agent doc for these rules, `src/AGENTS.md`, with `src/CLAUDE.md` a symlink to it. It says what each Layer holds, where a new file goes and which doc to read: this record, a Package's README or its Package skill. A module gets an `AGENTS.md` of its own only for a trap its code cannot show.

Modules import one another by the direction alone until the code needs a map. The first import between two modules turns on `paired` in the app's oxlint config: from then on a module imports another only by a listed pair, and a pair may name the only exports it takes. Each vendor SDK stays in the folder of `infra/` that wires it, which `owners` names, and every other folder takes what it needs from there.

An app that already has a layout of its own keeps it. Grateful Me does not move to these Layers: its files stay where they are, and each Package README's `## Source` section names them there.

## Considered options

- **A flat `src/utils/` and `src/components/`**, as the Package examples showed. Each new file has an obvious home, and the folder grows without a boundary: a storage instance, a reminder schedule and a crash screen sit side by side, and nothing says which may import which.
- **Everything in `src/modules/`**, the SDK wiring a module of its own. One rule, but storage, analytics and error reporting are what every feature imports, so every module would import from several others, and the direction between them would be gone.
- **Feature-Sliced Design's full Layer set**, with `processes`, `pages`, `widgets`, `features`, `entities` and `shared`. It holds the direction this record wants, with more Layers than an app of this size has code for, and Expo Router already owns the pages as `app/`.
- **Any module imports any other.** The Layers alone would hold, but the graph between modules would grow with nothing to show it, and a cycle could form unseen.
- **Folders by kind inside a module**, `components/`, `hooks/` and `utils/`, as Grateful Me has them. Each file has an obvious place, but one change crosses all three, and a large module only gets three long lists in place of one.
- **An `index.ts` in every topic folder.** It would hide a topic's files from its neighbours, at the cost of a second set of entries inside one module, which nobody outside may use.
- **An `index.ts` in every Layer**, `shared/` and `providers/` included. Every import would read the same, at the cost of loading every hook, helper and component of `shared/` for one of them.
- **An `AGENTS.md` in every Layer and module**. Each folder explains itself, and the files repeat what the code and this record already say, so an agent reads more and the copies drift apart.
- **A starter alone**, with the folders in place and no rule that holds them. The Starter of ADR 0022 gives a new app its folders on the first day, and only the lint keeps them after it.

## Consequences

- A Package README names each example's file by its path in these Layers, such as `// src/infra/storage/index.ts`, and imports through the `@/` alias of `src/`: `@/infra/storage`, `@/modules/reminders`, `@/localization`. Within one module or one `infra/` folder, a file imports its neighbour by a relative path. Its `## Source` section keeps the paths of Grateful Me.
- Each Package skill points at this record before its setup steps: its paths follow these Layers, an app with a layout of its own keeps it, and the skill never moves a file the app has. A step that tells the agent to read what the app has may name both `src/app/_layout.tsx` and `app/_layout.tsx`.
- `@byarcadia-app/oxlint-config` holds the direction and the ban on `export *`, as the subpath export `./layers`. It turns an app's map of its Layers into `no-restricted-imports` overrides and bans `export *` in each `index.ts` another Layer enters through. The preset itself sets neither, since the map is the app's.
- Once `paired` is on, a new import between modules fails lint until its pair is listed, and the pull request that adds the pair says why the module needs it.
- When two overrides match a file, oxlint keeps the last one's `no-restricted-imports` whole. `layerOverrides` gives each file set its full rule, so an override the app adds after the Layers, such as its Package candidates', carries `ownerPatterns` itself, or the vendor SDKs open to its files.
- `folderProblems` of `@byarcadia-app/oxlint-config/testing` holds the folders, which a lint rule never sees: an app runs it as a test. It also refuses more than 15 files beside each other, and an app that adopts it late lists there its fuller folders, and `src/shared/` with the number of its files outside a topic.
- A deep import past an `index.ts` is listed per file in `deepImports`, such as the root layout's `@/infra/error-reporting/init`.
- The preset and `layerOverrides` carry the native import bans ([the oxlint-config README](../../tools/oxlint-config/README.md#the-five-bans) lists them). An override replaces the preset's `no-restricted-imports` whole, so each override `layerOverrides` returns holds them too, and an override the app adds after it spreads `importBans()`.
